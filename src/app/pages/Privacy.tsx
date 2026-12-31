// Privacy: what Joe Weather keeps, where, and how to delete it. Plain words, short.

import { Link } from 'react-router-dom';
import { Page } from '../components/Page.js';

export function Privacy() {
  return (
    <Page>
      <article className="prose">
        <h1 className="page-title">Privacy</h1>
        <p className="lead">
          Joe Weather is a small friends-and-family project. It doesn’t show ads, sell data, or follow you around the web.
          Here’s everything it handles.
        </p>

        <h2>Without an account</h2>
        <p>
          Your activities and spots are saved in this browser. They don’t leave your device, except the map coordinates of your
          spots, which are needed to look up their weather.
        </p>

        <h2>Weather lookups</h2>
        <p>
          To score your days, our server asks public weather and water services about your spots’ coordinates: Open-Meteo, NOAA,
          the National Weather Service, USGS and USDA NRCS. Those requests don’t include your name, your email or anything else
          about you.
        </p>

        <h2>Your rough location</h2>
        <p>
          The welcome screen shows the weather where you are, using the city-level location your internet connection gives
          away. It isn’t stored. Joe never asks for your device’s precise location unless you tap “Use my location” when adding
          a spot.
        </p>

        <h2>If you sign in</h2>
        <p>
          We keep your email address and your activities and spots, so they sync between your devices. Sign-in codes are sent by
          email through Resend. Your account is stored with Neon (database) and the app runs on Vercel, both in the United
          States. A sign-in cookie keeps you signed in for up to 90 days. Our host keeps short-lived request logs (which include
          IP addresses) for security and troubleshooting.
        </p>

        <h2>What we don’t do</h2>
        <p>
          No ads, no analytics or tracking cookies, and we never sell or share your information. The only outside service your
          browser talks to directly is Google Fonts, for the lettering, which sees your IP address the way any website would.
        </p>

        <h2>Deleting your data</h2>
        <p>
          <Link to="/settings">Settings</Link> → <strong>Delete my account</strong> removes your email and everything stored with
          it. What’s saved on your devices stays until you remove it there (Settings → Start over).
        </p>

        <p className="muted small">Last updated October 6, 2026. If anything here changes, this page will say so.</p>
      </article>
    </Page>
  );
}
