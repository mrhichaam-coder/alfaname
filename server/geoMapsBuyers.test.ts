import dns from 'node:dns/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractGeoDomainParts } from '../shared/buyerFinderTypes.ts';
import {
  GoogleMapsApiError,
  enrichPlacesWithEmails,
  extractContactLinksFromHtml,
  extractEmailsFromHtml,
  isValidBusinessEmail,
  runGeoMapsBuyerSearch,
  searchGoogleMapsPlaces,
} from './geoMapsBuyers.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('extractGeoDomainParts', () => {
  it('detects city + service in CityService domains', () => {
    expect(extractGeoDomainParts('AustinPlumber.com')).toEqual({
      city: 'Austin',
      service: 'Plumber',
    });
    expect(extractGeoDomainParts('MiamiDentist.com')).toEqual({
      city: 'Miami',
      service: 'Dentist',
    });
  });

  it('detects service + city in ServiceCity domains', () => {
    expect(extractGeoDomainParts('RoofingDenver.com')).toEqual({
      city: 'Denver',
      service: 'Roofing',
    });
  });

  it('falls back cleanly when tokens are unrecognized', () => {
    expect(extractGeoDomainParts('GreenValleyBakery.com')).toEqual({
      city: 'Greenvalley',
      service: 'Bakery',
    });
  });
});

describe('isValidBusinessEmail & extractEmailsFromHtml', () => {
  it('filters out image filenames, placeholders, and tracking domains', () => {
    expect(isValidBusinessEmail('hello@austinplumbing.com')).toBe(true);
    expect(isValidBusinessEmail('hero@2x.png')).toBe(false);
    expect(isValidBusinessEmail('logo.webp')).toBe(false);
    expect(isValidBusinessEmail('user@example.com')).toBe(false);
    expect(isValidBusinessEmail('abc@sentry.io')).toBe(false);
    expect(isValidBusinessEmail('no-reply@company.com')).toBe(false);
  });

  it('extracts mailto links, entity-encoded emails, and prioritizes same-domain emails', () => {
    const html = `
      <html>
        <body>
          <a href="mailto:Dispatch@AustinFlow.com?subject=Help">Email Dispatch</a>
          <p>Owner contact: owner&#64;austinflow.com</p>
          <p>Support: partner@gmail.com</p>
          <img src="/assets/badge@2x.png" />
          <script>const s = "hash@sentry.io";</script>
        </body>
      </html>
    `;
    const emails = extractEmailsFromHtml(html, 'https://austinflow.com/');
    expect(emails).toContain('dispatch@austinflow.com');
    expect(emails).toContain('owner@austinflow.com');
    expect(emails).toContain('partner@gmail.com');
    expect(emails[0]).toMatch(/@austinflow\.com$/);
    expect(emails.some((e) => e.includes('sentry') || e.includes('.png'))).toBe(false);
  });
});

describe('extractContactLinksFromHtml', () => {
  it('collects same-origin contact/about links and ignores off-site URLs', () => {
    const html = `
      <nav>
        <a href="/contact-us">Contact</a>
        <a href="/about">About</a>
        <a href="/pricing">Pricing</a>
        <a href="https://facebook.com/contact">Facebook</a>
        <a href="mailto:hi@example.org">Email</a>
      </nav>
    `;
    const links = extractContactLinksFromHtml(html, 'https://austinflow.com/');
    expect(links).toEqual([
      'https://austinflow.com/contact-us',
      'https://austinflow.com/about',
    ]);
  });
});

describe('searchGoogleMapsPlaces', () => {
  it('sends X-Goog-Maps-Solution-ID header and parses Places API (New) results', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          places: [
            {
              id: 'place_1',
              displayName: { text: 'Austin Flow Plumbing' },
              formattedAddress: '100 Congress Ave, Austin, TX 78701',
              location: { latitude: 30.264, longitude: -97.743 },
              googleMapsUri: 'https://maps.google.com/?cid=123',
              websiteUri: 'https://austinflow.com',
              nationalPhoneNumber: '(512) 555-0100',
              rating: 4.9,
              userRatingCount: 210,
              businessStatus: 'OPERATIONAL',
              primaryTypeDisplayName: { text: 'Plumber' },
            },
          ],
          nextPageToken: 'page_2_tok',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const result = await searchGoogleMapsPlaces('Plumber in Austin, TX', 'test-maps-key');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Record<string, string>;
    expect(headers['X-Goog-Maps-Solution-ID']).toBe('gmp_mcp_codeassist_v1_aistudio');
    expect(headers['X-Goog-Api-Key']).toBe('test-maps-key');
    expect(headers['X-Goog-FieldMask']).toContain('places.websiteUri');

    expect(result.nextPageToken).toBe('page_2_tok');
    expect(result.places).toHaveLength(1);
    expect(result.places[0].companyName).toBe('Austin Flow Plumbing');
    expect(result.places[0].location).toEqual({ lat: 30.264, lng: -97.743 });
  });

  it('throws quotaExceeded without retrying on HTTP 429', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' },
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(searchGoogleMapsPlaces('Plumber in Austin', 'test-key')).rejects.toMatchObject({
      name: 'GoogleMapsApiError',
      statusCode: 429,
      quotaExceeded: true,
    } satisfies Partial<GoogleMapsApiError>);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('flags HTTP-referrer restrictions on 403 without retrying', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { status: 'PERMISSION_DENIED', message: 'Requests from referer are blocked.' },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(searchGoogleMapsPlaces('Plumber in Austin', 'test-key')).rejects.toMatchObject({
      statusCode: 403,
      referrerBlocked: true,
    } satisfies Partial<GoogleMapsApiError>);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('runGeoMapsBuyerSearch & enrichPlacesWithEmails', () => {
  it('queries Google Maps, extracts emails from business websites, and filters onlyWithEmails', async () => {
    vi.spyOn(dns, 'lookup').mockResolvedValue([{ address: '93.184.216.34', family: 4 }] as never);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://places.googleapis.com/v1/places:searchText') {
        return new Response(
          JSON.stringify({
            places: [
              {
                id: 'p_with_email',
                displayName: { text: 'Capital City Plumbing' },
                formattedAddress: '200 S Lamar Blvd, Austin, TX',
                location: { latitude: 30.26, longitude: -97.76 },
                googleMapsUri: 'https://maps.google.com/?cid=1',
                websiteUri: 'https://example-plumber-one.org/',
                rating: 4.8,
                userRatingCount: 150,
                primaryTypeDisplayName: { text: 'Plumber' },
              },
              {
                id: 'p_no_email',
                displayName: { text: 'No Email Pipes LLC' },
                formattedAddress: '300 E 6th St, Austin, TX',
                googleMapsUri: 'https://maps.google.com/?cid=2',
                websiteUri: 'https://example-plumber-two.org/',
                rating: 4.2,
                userRatingCount: 20,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (url === 'https://example-plumber-one.org/') {
        return new Response(
          '<html><body><a href="/contact">Contact</a></body></html>',
          { status: 200, headers: { 'Content-Type': 'text/html' } },
        );
      }

      if (url === 'https://example-plumber-one.org/contact') {
        return new Response(
          '<html><body>Email us: <a href="mailto:service@example-plumber-one.org">Contact</a></body></html>',
          { status: 200, headers: { 'Content-Type': 'text/html' } },
        );
      }

      if (url === 'https://example-plumber-two.org/') {
        return new Response('<html><body>Call us only.</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        });
      }

      return new Response('', { status: 404 });
    });

    const filteredRes = await runGeoMapsBuyerSearch({
      apiKey: 'fake-maps-key',
      domain: 'AustinPlumber.com',
      service: 'Plumber',
      city: 'Austin, TX',
      onlyWithEmails: true,
    });

    expect(filteredRes.source).toBe('google_maps_places_api');
    expect(filteredRes.totalMapsResults).toBe(2);
    expect(filteredRes.emailsFoundCount).toBe(1);
    expect(filteredRes.buyers).toHaveLength(1);
    expect(filteredRes.buyers[0].companyName).toBe('Capital City Plumbing');
    expect(filteredRes.buyers[0].emails).toEqual(['service@example-plumber-one.org']);
    expect(filteredRes.buyers[0].suggestedPitch.subject).toContain('AustinPlumber.com');
  });

  it('enrichPlacesWithEmails preserves all listings when onlyWithEmails is false and ranks email holders first', async () => {
    vi.spyOn(dns, 'lookup').mockResolvedValue([{ address: '93.184.216.34', family: 4 }] as never);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html><body>No email here</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    );

    const out = await enrichPlacesWithEmails({
      query: 'Plumber in Austin, TX',
      domain: 'AustinPlumber.com',
      service: 'Plumber',
      city: 'Austin, TX',
      onlyWithEmails: false,
      places: [
        {
          placeId: 'p1',
          companyName: 'Hill Country Plumbing',
          formattedAddress: 'Austin, TX',
          rating: 4.5,
          userRatingCount: 40,
        },
      ],
    });

    expect(out.buyers).toHaveLength(1);
    expect(out.buyers[0].emails).toEqual([]);
    expect(out.buyers[0].rank).toBe(1);
  });
});
