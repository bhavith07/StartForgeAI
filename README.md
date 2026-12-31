THE STARTFORGEAI:
This contains frontend and backend.
Added gemini intigration to the application.
use api key in a .env file so it could use the api.
file should only contain the key nothing else.
Eg: GEMINI_API="YOUR API KEY"(remove the quotes and enter your key).
gemini analysis is working.
and also added the option to download pdf report of the data.
it will analyse the weakness andvantage of your startup idea.
we added mongo db connection to the application so we can save our login info.
and also it contains login athentcation system.
also improved the navebar.
Currently its in development phase.
Thank you .

## Technology founder guide upgrade

New startup assessments save a structured `founder_guide` JSONB payload in the existing `startup_analyses` table. Apply `backend/migrations/005_add_founder_guide.sql` to the same PostgreSQL database before starting the updated backend. The migration is additive and leaves existing report rows available; older rows continue to use the legacy report view.

The backend defaults to the current `gemini-3.8-flash` model. `GEMINI_MODEL` can override the model and `GEMINI_API_KEY` remains required. Token access and quotas depend on the Gemini API project's tier. Google Search grounding used by the separate industry competitor research action is not available on the Gemini 3 free API tier; this assessment does not enable grounding or trigger search calls.

The startup learning section uses YouTube Data API v3. Enable **YouTube Data API v3** in a Google Cloud project, create an API key, and add `YOUTUBE_API_KEY=your_key` to `backend/.env` (keep this key on the backend; do not add it to the frontend). The endpoint searches embeddable videos and orders them by YouTube's `rating` score. YouTube's API quota and availability apply.

## Nearby business and software-company search

Nearby searches use **Places API (New)** Text Search. Enable Places API (New) in Google Cloud, ensure billing is configured, and add `PLACES_API_KEY=your_key` to `backend/.env` (the backend also accepts `GOOGLE_PLACES_API_KEY`). Keep this key on the backend. The software-company search accepts terms such as `software companies`, `software company`, `IT companies`, and `SaaS companies`; enter the target city or area and choose a radius.

Google Places listings are shown live with Google Maps links and attribution. The app stores only Google place IDs in search history; it does not store business names or addresses, export Places listings to PDF, or send them to Gemini. To show the results on the in-page Google map, also enable **Maps JavaScript API**, create a browser key restricted to your development/production website referrers and that API, then add `VITE_GOOGLE_MAPS_API_KEY=your_browser_key` to `frontend/.env`. Keep this browser key separate from the backend Places key. Select a saved search and run it again to refresh the results. Google search coverage is ranked and incomplete, and Google Cloud billing and API quotas apply.

Each live listing also has an on-demand **View reviews** action. It requests the Google rating, up to five attributed review snippets, and Google's own review summary when available. Review text is fetched live and is not persisted, exported, or sent to Gemini. Place Details review fields can incur the Places API Enterprise + Atmosphere SKU; review availability and summary availability vary by place. The UI preserves Google's author attribution, review links, summary disclosure, and report/source links. Do not generate custom dos/don'ts from Google review content.
