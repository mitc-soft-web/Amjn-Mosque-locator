// AMJN Mosque Locator — Project Handbook Generator
// Run: node generate-handbook.js
// Requires: npm install docx   (run once in this folder)

const fs = require("fs");
const path = require("path");

let docxLib;
try {
  docxLib = require("docx");
} catch {
  console.error("❌  docx not found. Run:  npm install docx  then try again.");
  process.exit(1);
}

const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageNumber, PageBreak, ExternalHyperlink,
  LevelFormat, TableOfContents,
} = docxLib;

// ─── Helpers ────────────────────────────────────────────────────────────────

const GREEN  = "166534";   // dark green for headings
const TEAL   = "0f766e";
const ACCENT = "15803d";
const LGRAY  = "F3F4F6";
const MGRAY  = "E5E7EB";
const DGRAY  = "374151";
const WHITE  = "FFFFFF";

const CONTENT_W = 9360;  // US Letter 8.5" – 2×1" margins
const COL_HALF  = 4680;
const COL_THIRD = 3120;
const COL_2T    = 6240;
const COL_T     = 2160; // narrow third

function h1(text, bookmark) {
  const children = [new TextRun({ text, bold: true, color: GREEN, font: "Arial" })];
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: bookmark
      ? [new docxLib.Bookmark({ id: bookmark, children })]
      : children,
    spacing: { before: 360, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "16a34a", space: 6 } },
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [new TextRun({ text, bold: true, color: TEAL, font: "Arial" })],
    spacing: { before: 280, after: 120 },
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    children: [new TextRun({ text, bold: true, color: DGRAY, font: "Arial" })],
    spacing: { before: 220, after: 80 },
  });
}

function p(text, opts = {}) {
  return new Paragraph({
    children: [new TextRun({
      text,
      font: "Arial",
      size: opts.size || 22,
      color: opts.color || DGRAY,
      bold: opts.bold || false,
      italics: opts.italic || false,
    })],
    spacing: { after: opts.after ?? 120 },
    alignment: opts.align || AlignmentType.LEFT,
  });
}

function pRuns(runs, after = 120) {
  return new Paragraph({
    children: runs.map(r =>
      r instanceof TextRun ? r :
      new TextRun({ font: "Arial", size: 22, color: DGRAY, ...r })
    ),
    spacing: { after },
  });
}

function bullet(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    children: [new TextRun({ text, font: "Arial", size: 22, color: DGRAY })],
    spacing: { after: 80 },
  });
}

function numbered(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "numbers", level },
    children: [new TextRun({ text, font: "Arial", size: 22, color: DGRAY })],
    spacing: { after: 80 },
  });
}

function code(text) {
  return new Paragraph({
    children: [new TextRun({ text, font: "Courier New", size: 18, color: "1e3a5f" })],
    spacing: { after: 60 },
    indent: { left: 720 },
    shading: { fill: "F1F5F9", type: ShadingType.CLEAR },
  });
}

function divider() {
  return new Paragraph({
    children: [new TextRun("")],
    border: { bottom: { style: BorderStyle.SINGLE, size: 3, color: MGRAY, space: 4 } },
    spacing: { after: 200 },
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function callout(label, text, fill = "DBEAFE", textColor = "1e3a5f") {
  const border = { style: BorderStyle.SINGLE, size: 1, color: "93C5FD" };
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({
      children: [new TableCell({
        borders: { top: border, bottom: border, left: { style: BorderStyle.THICK, size: 12, color: "3B82F6" }, right: border },
        shading: { fill, type: ShadingType.CLEAR },
        margins: { top: 100, bottom: 100, left: 160, right: 160 },
        children: [
          new Paragraph({ children: [new TextRun({ text: label, bold: true, font: "Arial", size: 20, color: textColor })], spacing: { after: 60 } }),
          new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 20, color: textColor })], spacing: { after: 0 } }),
        ],
      })],
    })],
  });
}

function greenCallout(label, text) {
  const border = { style: BorderStyle.SINGLE, size: 1, color: "86EFAC" };
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({
      children: [new TableCell({
        borders: { top: border, bottom: border, left: { style: BorderStyle.THICK, size: 12, color: "16a34a" }, right: border },
        shading: { fill: "DCFCE7", type: ShadingType.CLEAR },
        margins: { top: 100, bottom: 100, left: 160, right: 160 },
        children: [
          new Paragraph({ children: [new TextRun({ text: label, bold: true, font: "Arial", size: 20, color: "14532d" })], spacing: { after: 60 } }),
          new Paragraph({ children: [new TextRun({ text, font: "Arial", size: 20, color: "166534" })], spacing: { after: 0 } }),
        ],
      })],
    })],
  });
}

function twoColTable(headers, rows) {
  const hBorder = { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" };
  const mkCell = (text, isHeader = false, w = COL_HALF) =>
    new TableCell({
      borders: { top: hBorder, bottom: hBorder, left: hBorder, right: hBorder },
      shading: { fill: isHeader ? "1e3a5f" : WHITE, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      width: { size: w, type: WidthType.DXA },
      children: [new Paragraph({
        children: [new TextRun({ text, font: "Arial", size: isHeader ? 19 : 20,
          color: isHeader ? WHITE : DGRAY, bold: isHeader })],
        spacing: { after: 0 },
      })],
    });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [COL_HALF, COL_HALF],
    rows: [
      new TableRow({ children: headers.map(h => mkCell(h, true)) }),
      ...rows.map(r => new TableRow({ children: r.map(c => mkCell(c)) })),
    ],
  });
}

function threeColTable(headers, rows, widths = [COL_THIRD, COL_THIRD, COL_THIRD]) {
  const hBorder = { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" };
  const mkCell = (text, isHeader = false, w = COL_THIRD) =>
    new TableCell({
      borders: { top: hBorder, bottom: hBorder, left: hBorder, right: hBorder },
      shading: { fill: isHeader ? "1e3a5f" : WHITE, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      width: { size: w, type: WidthType.DXA },
      children: [new Paragraph({
        children: [new TextRun({ text, font: "Arial", size: isHeader ? 19 : 20,
          color: isHeader ? WHITE : DGRAY, bold: isHeader })],
        spacing: { after: 0 },
      })],
    });
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((h, i) => mkCell(h, true, widths[i])) }),
      ...rows.map(r => new TableRow({ children: r.map((c, i) => mkCell(c, false, widths[i])) })),
    ],
  });
}

function gap(size = 160) {
  return new Paragraph({ children: [new TextRun("")], spacing: { after: size } });
}

// ─── Document ────────────────────────────────────────────────────────────────

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } },
        }, {
          level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 1080, hanging: 360 } } },
        }],
      },
      {
        reference: "numbers",
        levels: [{
          level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } },
        }],
      },
    ],
  },

  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial", color: GREEN },
        paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 },
      },
      {
        id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial", color: TEAL },
        paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 },
      },
      {
        id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 23, bold: true, font: "Arial", color: DGRAY },
        paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 },
      },
    ],
  },

  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          children: [
            new TextRun({ text: "AMJN Mosque Locator — Developer Handbook", font: "Arial", size: 18, color: "9CA3AF" }),
            new TextRun({ text: "\t", font: "Arial" }),
            new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 18, color: "9CA3AF" }),
          ],
          tabStops: [{ type: "right", position: 9360 }],
          border: { bottom: { style: BorderStyle.SINGLE, size: 3, color: MGRAY, space: 4 } },
          spacing: { after: 0 },
        })],
      }),
    },

    children: [

      // ════════════════════════════════════════════════════════
      // COVER PAGE
      // ════════════════════════════════════════════════════════
      gap(800),
      new Paragraph({
        children: [new TextRun({ text: "🕌  AMJN", font: "Arial", size: 72, bold: true, color: GREEN })],
        alignment: AlignmentType.CENTER, spacing: { after: 80 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Mosque Locator", font: "Arial", size: 56, bold: true, color: TEAL })],
        alignment: AlignmentType.CENTER, spacing: { after: 200 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Developer Handbook", font: "Arial", size: 36, color: DGRAY })],
        alignment: AlignmentType.CENTER, spacing: { after: 120 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Ahmadiyya Muslim Jamaʿat Nigeria", font: "Arial", size: 26, color: "6B7280", italics: true })],
        alignment: AlignmentType.CENTER, spacing: { after: 600 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "“Love for All, Hatred for None”", font: "Arial", size: 26, color: GREEN, italics: true, bold: true })],
        alignment: AlignmentType.CENTER, spacing: { after: 800 },
      }),
      new Paragraph({
        children: [new TextRun({ text: `Version 1.0  •  ${new Date().toLocaleDateString("en-GB", { day:"numeric", month:"long", year:"numeric" })}`, font: "Arial", size: 20, color: "9CA3AF" })],
        alignment: AlignmentType.CENTER, spacing: { after: 0 },
      }),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // TABLE OF CONTENTS
      // ════════════════════════════════════════════════════════
      new TableOfContents("Table of Contents", {
        hyperlink: true,
        headingStyleRange: "1-3",
        stylesWithLevels: [{ styleId: "Heading1", level: 1 }, { styleId: "Heading2", level: 2 }],
      }),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 1 — INTRODUCTION
      // ════════════════════════════════════════════════════════
      h1("1. Introduction", "ch1"),
      p("The AMJN Mosque Locator is a full-featured web application built for the Ahmadiyya Muslim Jamaʿat Nigeria (AMJN). It helps members and visitors across Nigeria find the nearest Ahmadiyya mosque, get directions, stay updated with community news, and locate the Qiblah direction for prayer."),
      gap(80),
      h2("1.1  Purpose & Goals"),
      bullet("Help users instantly find the nearest Ahmadiyya mosque using GPS."),
      bullet("Provide an interactive map experience filtered to Ahmadiyya mosques only."),
      bullet("Surface live Friday sermon summaries and Nigeria/world Ahmadiyya news."),
      bullet("Offer a built-in Qiblah compass that works on mobile devices."),
      bullet("Allow administrators to manage mosque records from within the app."),
      gap(80),
      h2("1.2  Who This Handbook Is For"),
      p("This handbook is written for developers who want to understand, maintain, or extend the AMJN Mosque Locator. It explains every feature, how it was built, which libraries are used, and why each design decision was made. No prior knowledge of the project is assumed."),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 2 — TECH STACK
      // ════════════════════════════════════════════════════════
      h1("2. Tech Stack & Dependencies", "ch2"),
      p("The application is built entirely with modern JavaScript and has no server-side rendering. All pages are rendered in the browser (SPA)."),
      gap(80),
      h2("2.1  Core Framework"),
      threeColTable(
        ["Package", "Version", "Purpose"],
        [
          ["React", "19.x", "UI rendering library — handles all component logic and re-renders"],
          ["Vite", "7.x", "Build tool and dev server — replaces Create React App; extremely fast HMR"],
          ["React Router DOM", "7.x", "Client-side routing — all URL navigation without page reloads"],
        ],
        [COL_T + 200, COL_T - 200, COL_2T]
      ),
      gap(160),
      h2("2.2  Map & Location"),
      threeColTable(
        ["Package", "Version", "Purpose"],
        [
          ["@react-google-maps/api", "2.x", "React wrapper for the Google Maps JavaScript SDK"],
          ["Google Maps JavaScript API", "Latest", "Renders the interactive map, markers, directions, info windows"],
          ["Google Places API", "Latest", "textSearch and nearbySearch for finding Ahmadiyya mosques"],
          ["Browser Geolocation API", "Native", "Gets the user’s GPS coordinates via navigator.geolocation"],
        ],
        [COL_T + 400, COL_T - 400, COL_2T]
      ),
      gap(160),
      h2("2.3  UI & Styling"),
      threeColTable(
        ["Package", "Purpose", "Notes"],
        [
          ["react-icons", "Icon library (FaHome, FaCompass, etc.)", "Used throughout — imports from react-icons/fa"],
          ["CSS Custom Properties", "Theme variables (--green, --gray-*, --white)", "All colours defined in :root in index.css"],
          ["index.css", "Global stylesheet for every component", "No CSS-in-JS or Tailwind — plain scoped CSS classes"],
        ],
        [COL_THIRD + 200, COL_THIRD + 200, COL_THIRD - 400]
      ),
      gap(160),
      h2("2.4  Data & Networking"),
      threeColTable(
        ["Package / API", "Purpose", "Notes"],
        [
          ["Axios", "HTTP client for calling the backend REST API", "Wrapped in src/Services/MosqueService.js"],
          ["allorigins.win proxy", "CORS proxy for fetching alislam.org RSS feed", "Used in News.jsx to bypass browser CORS restriction"],
          ["DOMParser (native)", "Parses the XML RSS feed into usable objects", "Built into every modern browser, no library needed"],
        ],
        [COL_THIRD + 200, COL_THIRD + 200, COL_THIRD - 400]
      ),
      gap(160),
      h2("2.5  State Management"),
      p("The app deliberately avoids Redux or Zustand. All state is handled using React’s built-in primitives:"),
      bullet("useState — local component state (mosque list, map center, loading flags, etc.)"),
      bullet("useContext — two global contexts: AuthContext (admin login state) and FavouriteContext (saved mosques)"),
      bullet("useOutletContext — passes the search handler from Layout down to Home without prop drilling"),
      bullet("useCallback / useEffect — control side effects (location fetch, Google Places calls, RSS parsing)"),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 3 — PROJECT STRUCTURE
      // ════════════════════════════════════════════════════════
      h1("3. Project Structure", "ch3"),
      p("All source code lives inside the src/ directory. Here is the full layout:"),
      gap(80),
      code("amjn-mosque-locator/"),
      code("  src/"),
      code("    App.jsx              ← Root component; defines all routes"),
      code("    main.jsx             ← React DOM entry point"),
      code("    index.css            ← Global stylesheet (all CSS for every page)"),
      code(""),
      code("    Pages/"),
      code("      Layout.jsx         ← Shared shell: NavBar + SideBar + Outlet"),
      code("      Home.jsx           ← Mosque listing page (search, filter, pagination)"),
      code("      MapView.jsx        ← Google Maps page with Ahmadiyya markers"),
      code("      MosqueDetail.jsx   ← Single mosque profile page"),
      code("      Favourites.jsx     ← Saved mosques list"),
      code("      News.jsx           ← Live sermon + Nigeria/world news feed"),
      code("      Qiblah.jsx         ← Qiblah compass with device orientation"),
      code("      AddMosque.jsx      ← Admin: add a new mosque"),
      code("      EditMosque.jsx     ← Admin: edit an existing mosque"),
      code("      AdminProfile.jsx   ← Admin dashboard"),
      code("      LoginPage.jsx      ← Admin login form"),
      code(""),
      code("    Components/"),
      code("      NavBar.jsx               ← Top bar: location indicator + search"),
      code("      SideBar.jsx              ← Left nav: logo + links"),
      code("      Footer.jsx               ← Bottom: social links + quick links"),
      code("      MosqueCard.jsx           ← Card shown in the mosque grid"),
      code("      NearestAhmadiyyaBanner.jsx  ← Auto-detect nearest Ahmadiyya mosque"),
      code("      MosqueMapSearch.jsx      ← Custom Ahmadiyya-only map search"),
      code("      OnboardingOverlay.jsx    ← First-launch welcome/demo screen"),
      code(""),
      code("    Context/"),
      code("      UserContext.jsx        ← Admin authentication context"),
      code("      Favouritecontext.jsx   ← Favourites list context"),
      code(""),
      code("    Services/"),
      code("      MosqueService.js   ← All Axios calls to the backend API"),
      code(""),
      code("    Utils/"),
      code("      ProtectedRoute.jsx  ← Route guard for admin-only pages"),
      code("      Location.js         ← Haversine distance formula"),
      gap(200),
      h2("3.1  Routing Table"),
      p("All routes are defined in App.jsx. The /login route sits outside the Layout shell; all others share the sidebar and navbar."),
      gap(80),
      twoColTable(
        ["URL Path", "Component / Purpose"],
        [
          ["/login", "LoginPage — Admin authentication form"],
          ["/", "Home — Mosque listing with search and nearest mosque banner"],
          ["/map-view", "MapView — Google Maps with Ahmadiyya markers and custom search"],
          ["/m/:id", "MosqueDetail — Full details, photos, directions for one mosque"],
          ["/favourites", "Favourites — User’s saved mosques"],
          ["/news", "News — Live sermon, Nigeria news, world news, social links"],
          ["/qiblah", "Qiblah — Compass page pointing toward the Kaaba"],
          ["/addmosque", "AddMosque — Admin only: create mosque record"],
          ["/edit/:id", "EditMosque — Admin only: update mosque record"],
          ["/admin", "AdminProfile — Admin dashboard and account settings"],
        ]
      ),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 4 — CORE ARCHITECTURE
      // ════════════════════════════════════════════════════════
      h1("4. Core Architecture", "ch4"),
      h2("4.1  Layout Shell Pattern"),
      p("Every page (except the login page) is wrapped in Layout.jsx. The Layout component renders the SideBar, the NavBar, and the current page content via React Router’s <Outlet>. This means the navigation is mounted once; only the inner content re-renders when the user navigates."),
      gap(80),
      callout("Why this matters",
        "Without the Layout pattern, each page would have to import and render its own NavBar and SideBar, making them duplicated and hard to keep in sync. The Layout centralises navigation in one place."),
      gap(160),
      h2("4.2  Search Handler Registration (useOutletContext)"),
      p("The NavBar displays a search input, but only on the Home page. The challenge is that the NavBar lives in Layout while the search handler (handleSearch) lives in Home."),
      p("This is solved using React Router’s useOutletContext:"),
      numbered("Layout creates a registerSearch callback and passes it to the Outlet via context."),
      numbered("Home calls registerSearch(handleSearch) inside a useEffect when it mounts."),
      numbered("Layout stores the handler in state (onSearch) and passes it to NavBar."),
      numbered("When the user navigates away, Layout resets onSearch to null, hiding the search bar on other pages."),
      gap(80),
      greenCallout("Key files", "Layout.jsx (owns NavBar + registerSearch state)  |  Home.jsx (calls registerSearch)  |  NavBar.jsx (renders search only when onSearch prop is provided)"),
      gap(160),
      h2("4.3  Global Contexts"),
      threeColTable(
        ["Context", "File", "What it provides"],
        [
          ["AuthContext", "Context/UserContext.jsx", "AdminData (logged-in admin object) and logout() function. Wraps the entire app in App.jsx."],
          ["FavouriteContext", "Context/Favouritecontext.jsx", "favouriteMosques array and setFavouriteMosques. Any page can read/update the saved list."],
        ],
        [COL_THIRD - 200, COL_THIRD, COL_THIRD + 200]
      ),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 5 — FEATURES
      // ════════════════════════════════════════════════════════
      h1("5. Features", "ch5"),

      // 5.1 Home
      h2("5.1  Home Page — Mosque Listing"),
      h3("What it does"),
      p("The Home page is the main landing screen. It fetches every mosque in the AMJN database, displays them in a responsive card grid, and lets users search by name, state, or region. It also shows the Nearest Ahmadiyya Mosque banner at the top."),
      h3("How it was built"),
      bullet("On mount, useEffect calls MosqueService.getMosques() which makes a GET request to the backend API."),
      bullet("The returned array is stored in the mosques state variable."),
      bullet("A handleSearch function filters mosques client-side by comparing the query string against name, state, region, jamaat, and address fields."),
      bullet("The filtered list is paginated (10 per page) and displayed in a CSS grid of MosqueCard components."),
      bullet("The registerSearch(handleSearch) call wires the search bar in the NavBar to this filter logic."),
      h3("Key state variables"),
      twoColTable(
        ["State", "Purpose"],
        [
          ["mosques", "Full list of mosque objects from the API"],
          ["filtered", "Subset matching the current search query"],
          ["loading", "Boolean: shows skeleton cards while API call is in progress"],
          ["currentPage", "Current page number for pagination"],
          ["userLocation", "{ lat, lng } from the browser Geolocation API"],
        ]
      ),
      gap(160),

      // 5.2 Nearest Banner
      h2("5.2  Nearest Ahmadiyya Mosque Banner"),
      h3("What it does"),
      p("A green banner near the top of the Home page shows the single nearest Ahmadiyya mosque to the user, with a distance badge, a View Details button, and a Get Directions link."),
      h3("How it was built"),
      p("The banner uses a two-step strategy to get the best result quickly without blocking the UI:"),
      numbered("Step 1 (instant, synchronous): Loops over the mosques array already loaded on the page. Uses the Haversine formula (src/Utils/Location.js) to calculate the distance from the user’s GPS coordinates to each mosque. The closest one is displayed immediately."),
      numbered("Step 2 (async enrichment): Waits for the Google Maps SDK to load by polling window.google every 800ms. Once loaded, runs PlacesService.nearbySearch() with the keyword “Ahmadiyya mosque” and a 20km radius. If a Google Places result is found closer than the DB result, it replaces it with a “via Google Maps” badge."),
      callout("Why poll window.google instead of using useJsApiLoader?",
        "MapView.jsx already calls useJsApiLoader to load the Google Maps SDK. React throws an error if two components both call useJsApiLoader with the same API key. Polling window.google avoids the conflict completely."),
      h3("Component file"),
      p("src/Components/NearestAhmadiyyaBanner.jsx"),
      gap(160),

      // 5.3 Map View
      h2("5.3  Map View"),
      h3("What it does"),
      p("A full-screen interactive Google Map showing all AMJN mosques from the database as green markers, plus a second layer of gold/yellow markers from a live Google Places search for “Ahmadiyya mosque” near the user. Users can click any marker to open an info window with the mosque name and a Directions button."),
      h3("How it was built"),
      bullet("useJsApiLoader (from @react-google-maps/api) loads the Google Maps SDK with the places library."),
      bullet("A GoogleMap component renders the map, centred on the user’s location."),
      bullet("Marker components are placed for each mosque in the database using their latitude/longitude coordinates."),
      bullet("A second useEffect fires when the map is ready (map state is set) and calls PlacesService.nearbySearch() to find Ahmadiyya mosques from Google’s database. These are shown as gold markers."),
      bullet("When a marker is clicked, its data is stored in selectedMosque state and an InfoWindow is rendered at that position."),
      bullet("A DirectionsRenderer component draws the route between the user and a selected mosque."),
      h3("Gold marker logic"),
      p("Google Places results are deduplicated against DB results by name comparison before being added to the ahmadiyyaPlaces state, preventing the same mosque appearing as both a green and gold marker."),
      h3("Key files"),
      bullet("src/Pages/MapView.jsx — main page"),
      bullet("src/Components/MosqueMapSearch.jsx — the custom Ahmadiyya-only search bar"),
      gap(160),

      // 5.4 Mosque Map Search
      h2("5.4  Ahmadiyya-Specific Map Search (MosqueMapSearch)"),
      h3("What it does"),
      p("Replaces the standard Google Places Autocomplete with a custom dropdown that only suggests Ahmadiyya mosques. Generic locations and non-Ahmadiyya mosques never appear in the results."),
      h3("How it was built"),
      bullet("The user types in the search input. After a 300ms debounce, two parallel searches run:"),
      bullet("DB search: instantly filters the mosques array already in memory by name, state, region, jamaat, and address. Results appear within milliseconds."),
      bullet("Google Places search: calls PlacesService.textSearch() with the query prefixed by “Ahmadiyya mosque” to force Ahmadiyya-specific results. Up to 4 Google results are appended."),
      bullet("Results from both sources are merged and deduplicated by name. Each result shows a mosque icon, the name, a subtitle, the distance, and a “Google” badge if the result came from Places."),
      bullet("Selecting a result calls onSelect(result) which pans the map to that location and zooms to level 16."),
      callout("Key UX detail",
        "The dropdown uses onMouseDown + e.preventDefault() instead of onClick. This prevents the input from losing focus (blur) before the selection registers, which would close the dropdown too early."),
      gap(160),

      // 5.5 NavBar
      h2("5.5  NavBar with Live Location Detection"),
      h3("What it does"),
      p("The top bar of every page shows the user’s current location city name (or coordinates if the city cannot be resolved). The location indicator is a clickable button that re-fetches the user’s position on demand."),
      h3("How it was built"),
      bullet("On mount, the NavBar calls navigator.geolocation.getCurrentPosition() immediately."),
      bullet("While detecting: a spinning FaSpinner icon is shown with the text “Detecting…”"),
      bullet("On success: if the Google Maps SDK is loaded (window.google?.maps?.Geocoder), a reverse geocode call resolves the coordinates to a city name. Otherwise, coordinates are shown directly (e.g. “6.524°, 3.379°”)."),
      bullet("On failure: a red FaExclamationCircle icon is shown with “Location denied”."),
      bullet("The location indicator is a <button> so clicking it re-triggers the geolocation call."),
      bullet("The search bar renders only when the onSearch prop is provided (it is null on pages other than Home)."),
      gap(160),

      // 5.6 News
      h2("5.6  News & Updates Page"),
      h3("What it does"),
      p("The News page shows three sections: the latest Friday sermon summary by Hazrat Mirza Masroor Ahmad (aba), Ahmadiyya Nigeria news cards, and World Ahmadiyya news cards. It also links to 8 official Ahmadiyya social channels."),
      h3("How it was built — Live Sermon Feed"),
      bullet("The alislam.org Friday sermon RSS feed (https://www.alislam.org/friday-sermon/rss.xml) cannot be fetched directly from a browser due to CORS restrictions."),
      bullet("The public CORS proxy https://api.allorigins.win/raw?url= is prepended to the RSS URL and the request is made with fetch() inside a useEffect on page load."),
      bullet("The XML response is parsed using the browser’s built-in DOMParser. The first <item> is extracted and its title, pubDate, and description fields are read."),
      bullet("HTML tags are stripped from the description by injecting it into a temporary div and reading textContent."),
      bullet("If the fetch fails (e.g. proxy is down), a static fallback sermon object is displayed so the page always shows content."),
      bullet("A pulsing red “LIVE” badge appears only when live data was successfully fetched."),
      h3("Nigeria & World news"),
      p("These are static cards defined in constant arrays (NIGERIA_NEWS and WORLD_NEWS). They link to official Ahmadiyya Nigeria press pages and alislam.org. They can be updated in News.jsx without any backend changes."),
      gap(160),

      // 5.7 Qiblah
      h2("5.7  Qiblah Compass"),
      h3("What it does"),
      p("A dedicated page that calculates the exact direction of the Kaaba in Mecca from the user’s GPS position and displays it as an animated compass. On mobile, the compass rotates in real time as the user turns their device. On desktop, it shows the fixed Qiblah bearing from North."),
      h3("The Qiblah bearing calculation"),
      p("The app uses the great-circle bearing formula (forward azimuth). The Kaaba is fixed at 21.4225°N, 39.8262°E:"),
      code("y = sin(Δλ) × cos(φ2)"),
      code("x = cos(φ1) × sin(φ2) − sin(φ1) × cos(φ2) × cos(Δλ)"),
      code("bearing = atan2(y, x) converted to degrees, normalised 0–360"),
      p("Where φ1/φ2 are user/Kaaba latitudes and Δλ is the longitude difference, all in radians."),
      h3("Device orientation (live compass)"),
      bullet("The DeviceOrientationEvent fires on mobile browsers and provides the device’s compass heading."),
      bullet("iOS 13+: DeviceOrientationEvent.requestPermission() must be called from a user gesture (button tap) before events are delivered. The button labelled “Enable Live Compass” triggers this call."),
      bullet("iOS fires e.webkitCompassHeading (0–360, clockwise from magnetic north)."),
      bullet("Android fires e.alpha (rotation around Z axis). Converted with: heading = (360 − e.alpha) % 360."),
      bullet("On desktop: navigator.userAgent check detects that the device is not mobile. compassState is immediately set to “desktop”, the orientation listener is never attached, and the compass shows the static Qiblah bearing with an informational note."),
      h3("The SVG compass"),
      bullet("Outer ring: degree tick marks every 5°, N/NE/E/SE/S/SW/W/NW labels. Rotates by −deviceHeading so N always faces magnetic north."),
      bullet("Inner circle: light green background."),
      bullet("Qiblah needle: a green arrow pointing upward in the SVG. Rotates by (qiblahBearing − deviceHeading). When this value is 0, the arrow points straight up, meaning the user is facing Qiblah."),
      bullet("Kaaba icon: a small dark green rectangle at the tip of the needle with a door and a horizontal “kiswa line” to suggest the appearance of the Kaaba."),
      bullet("Facing Qiblah banner: if the needle is within 8° of straight up, a pulsing green banner reads “You are facing the Qiblah!”"),
      h3("Key file"),
      p("src/Pages/Qiblah.jsx"),
      gap(160),

      // 5.8 Onboarding
      h2("5.8  Onboarding Splash Screen"),
      h3("What it does"),
      p("A full-screen overlay that appears once when the app first loads. It walks the user through 4 slides: a branded welcome screen and three feature highlights. After seeing it once, it never appears again."),
      h3("How it was built"),
      bullet("On mount, the component checks localStorage for the key amjn_onboarded_v1. If absent, the overlay is shown after a 250ms delay (so the app renders first)."),
      bullet("When the user taps Get Started or Skip, the key is written to localStorage and the overlay fades out. It will not appear again even after refreshing the page."),
      bullet("The overlay is mounted in App.jsx at the BrowserRouter level, ensuring it shows regardless of which route the user lands on."),
      h3("Slide structure"),
      bullet("Slide 1 (Welcome): green header panel with the official AMJN logo (white image on green background), app name in bold white text, organisation name, body text, and the tagline in italic green."),
      bullet("Slides 2–4 (Features): a colour-coded emoji box, bold feature title, description paragraph, and a coloured pill badge showing the key benefit."),
      bullet("Navigation: dot indicators at the bottom that can be clicked to jump to any slide. Back and Next/Get Started buttons. A Skip link in the top-right corner."),
      h3("Key file"),
      p("src/Components/OnboardingOverlay.jsx"),
      gap(160),

      // 5.9 Favourites
      h2("5.9  Favourites"),
      h3("What it does"),
      p("Users can save mosques to a favourites list. The list is stored in React context (not the backend) and persists while the session is open."),
      h3("How it was built"),
      bullet("FavouriteContext (Context/Favouritecontext.jsx) provides favouriteMosques (array) and setFavouriteMosques (setter). Both are initialised as an empty array in App.jsx."),
      bullet("The MosqueCard component reads this context. If the current mosque is in the array, a filled heart icon is shown; otherwise an outline heart."),
      bullet("Clicking the heart calls setFavouriteMosques to add or remove the mosque from the array."),
      bullet("The Favourites page simply renders all mosques in favouriteMosques using the same MosqueCard component."),
      gap(160),

      // 5.10 Admin
      h2("5.10  Admin System"),
      h3("What it does"),
      p("Authenticated administrators can log in, add new mosques, edit existing ones, and access an admin dashboard. All admin routes are protected by a route guard."),
      h3("How it was built"),
      bullet("LoginPage.jsx submits credentials to the backend. On success, the admin object is stored in AuthContext (Context/UserContext.jsx)."),
      bullet("ProtectedRoute.jsx wraps the admin routes. It reads AuthContext and redirects to /login if no admin is logged in."),
      bullet("AddMosque.jsx and EditMosque.jsx are form pages. On submit, they call MosqueService.createMosque() or MosqueService.updateMosque() which make POST/PUT requests to the backend API using Axios."),
      bullet("The sidebar shows an Add Mosque link only when AdminData is truthy (i.e. a user is logged in)."),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 6 — COMPONENTS REFERENCE
      // ════════════════════════════════════════════════════════
      h1("6. Components Reference", "ch6"),
      p("This chapter lists every component, its file path, its props, and its role."),
      gap(80),

      h2("6.1  Layout Components"),
      threeColTable(
        ["Component", "File", "Purpose"],
        [
          ["Layout", "Pages/Layout.jsx", "Shell wrapper: renders SideBar + NavBar + <Outlet>. Owns the registerSearch/onSearch state bridge."],
          ["SideBar", "Components/SideBar.jsx", "Left navigation panel. Shows the AMJN logo, nav links, and admin controls when logged in."],
          ["NavBar", "Components/NavBar.jsx", "Top bar. Shows the live location indicator and the search input (only on Home)."],
          ["Footer", "Components/Footer.jsx", "Bottom of every page. Shows official Ahmadiyya social links and quick navigation links."],
        ],
        [COL_THIRD - 200, COL_THIRD - 200, COL_THIRD + 400]
      ),
      gap(160),

      h2("6.2  Mosque Components"),
      threeColTable(
        ["Component", "File", "Key Props"],
        [
          ["MosqueCard", "Components/MosqueCard.jsx", "mosque (object) — renders the card shown in the Home grid and Favourites page."],
          ["NearestAhmadiyyaBanner", "Components/NearestAhmadiyyaBanner.jsx", "userLocation ({lat,lng}), mosques (array) — shows the single nearest Ahmadiyya mosque."],
          ["MosqueMapSearch", "Components/MosqueMapSearch.jsx", "mosques (array), userLocation, onSelect (callback) — the Ahmadiyya-only search bar on the Map page."],
        ],
        [COL_THIRD, COL_THIRD + 200, COL_THIRD - 200]
      ),
      gap(160),

      h2("6.3  UX Components"),
      threeColTable(
        ["Component", "File", "Purpose"],
        [
          ["OnboardingOverlay", "Components/OnboardingOverlay.jsx", "First-launch 4-slide welcome screen. Reads/writes localStorage key amjn_onboarded_v1."],
          ["ProtectedRoute", "Utils/ProtectedRoute.jsx", "Wrapper that redirects unauthenticated users away from admin pages."],
        ],
        [COL_THIRD, COL_THIRD + 200, COL_THIRD - 200]
      ),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 7 — API & DATA FLOW
      // ════════════════════════════════════════════════════════
      h1("7. API & Data Flow", "ch7"),
      h2("7.1  MosqueService"),
      p("All HTTP calls to the backend are centralised in src/Services/MosqueService.js. This file exports functions that use Axios. No page or component makes raw fetch() or axios() calls directly."),
      twoColTable(
        ["Function", "What it does"],
        [
          ["getMosques()", "GET /mosques — returns the full list of mosques from the database"],
          ["getMosqueById(id)", "GET /mosques/:id — returns a single mosque object"],
          ["createMosque(data)", "POST /mosques — creates a new mosque record (admin only)"],
          ["updateMosque(id, data)", "PUT /mosques/:id — updates an existing mosque record (admin only)"],
          ["deleteMosque(id)", "DELETE /mosques/:id — deletes a mosque (admin only)"],
        ]
      ),
      gap(160),

      h2("7.2  Google Maps Integration"),
      p("The app uses two Google APIs:"),
      bullet("Maps JavaScript API — renders the map, markers, info windows, and directions."),
      bullet("Places API — finds Ahmadiyya mosques not in the database via nearbySearch and textSearch."),
      p("The API key is stored in a .env file as VITE_GOOGLE_MAPS_API_KEY and referenced in code as import.meta.env.VITE_GOOGLE_MAPS_API_KEY. Never hard-code the API key in source files."),
      gap(80),
      callout("Google SDK loading rule",
        "useJsApiLoader is called only once in the application — inside MapView.jsx. Every other component that needs Google Maps checks window.google directly (usually by polling with setInterval). This prevents the “Google Maps already loaded” error."),
      gap(160),

      h2("7.3  Haversine Distance Formula"),
      p("The file src/Utils/Location.js exports a calculateDistance(lat1, lng1, lat2, lng2) function. It implements the Haversine formula to compute the straight-line distance (in kilometres) between two GPS coordinates on the surface of the Earth."),
      p("This function is used in:"),
      bullet("NearestAhmadiyyaBanner — to rank mosques by distance from the user."),
      bullet("MosqueMapSearch — to show “2.3 km” labels next to search results."),
      bullet("Qiblah.jsx — to calculate the distance from the user to Mecca."),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // CHAPTER 8 — STYLING SYSTEM
      // ════════════════════════════════════════════════════════
      h1("8. Styling System", "ch8"),
      h2("8.1  CSS Custom Properties (Variables)"),
      p("All colours and design tokens are defined in the :root block at the top of src/index.css. Every component uses these variables instead of hard-coded hex values, making it easy to retheme the whole app by changing a single file."),
      gap(80),
      twoColTable(
        ["Variable", "Value / Purpose"],
        [
          ["--green", "#16a34a — primary brand green (buttons, active states, icons)"],
          ["--green-dark", "#15803d — darker shade for hover states"],
          ["--green-pale", "#dcfce7 — very light green for badges and callout backgrounds"],
          ["--green-dark (text)", "#166534 — dark green text used on pale backgrounds"],
          ["--white", "#ffffff"],
          ["--gray-50 – 900", "Gray scale from near-white to near-black"],
          ["--red / --red-light", "Error colours for login and form validation"],
          ["--shadow / --shadow-md", "Box shadow definitions used on cards"],
          ["--radius / --radius-lg", "Border radius (8px / 12px)"],
          ["--sidebar-width", "240px — used to offset main content on desktop"],
        ]
      ),
      gap(160),
      h2("8.2  Responsive Design"),
      p("The app has three breakpoints:"),
      twoColTable(
        ["Breakpoint", "Behaviour"],
        [
          ["min-width: 1025px (default)", "Full layout: sidebar visible, content offset by --sidebar-width"],
          ["max-width: 1024px", "Footer switches from 3-column to 2-column grid"],
          ["max-width: 768px", "Sidebar hides off-screen (transform: translateX(-100%)). Hamburger menu appears. Content takes full width. Buttons stack vertically."],
          ["max-width: 480px", "Further compacting: smaller padding, smaller card images, single-column forms"],
        ]
      ),
      pageBreak(),

      // ════════════════════════════════════════════════════════
      // APPENDIX
      // ════════════════════════════════════════════════════════
      h1("Appendix", "appendix"),
      h2("A. Environment Variables"),
      p("Create a .env file in the project root (same level as package.json). It is not committed to version control."),
      code("VITE_GOOGLE_MAPS_API_KEY=your_key_here"),
      p("Ensure the key has the following APIs enabled in Google Cloud Console:"),
      bullet("Maps JavaScript API"),
      bullet("Places API"),
      bullet("Geocoding API"),
      gap(160),

      h2("B. Running the Project"),
      twoColTable(
        ["Command", "What it does"],
        [
          ["npm install", "Installs all dependencies listed in package.json"],
          ["npm run dev", "Starts the Vite development server at http://localhost:5173"],
          ["npm run build", "Builds the production bundle into the dist/ folder"],
          ["npm run preview", "Serves the built dist/ folder locally for testing"],
        ]
      ),
      gap(160),

      h2("C. Third-Party Data Sources"),
      twoColTable(
        ["Source", "Used for"],
        [
          ["https://www.alislam.org/friday-sermon/rss.xml", "Live Friday sermon RSS feed (News page)"],
          ["https://api.allorigins.win/raw?url=", "CORS proxy to fetch alislam.org RSS from the browser"],
          ["https://ahmadiyya.ng", "Official AMJN Nigeria website — logo source, social links, news links"],
          ["https://www.mta.tv  /  youtube.com/@mtaOnline1", "MTA International TV stream links"],
        ]
      ),
      gap(160),

      h2("D. Key Design Decisions Summary"),
      twoColTable(
        ["Decision", "Reason"],
        [
          ["No Redux or Zustand", "The app’s state is simple enough for useState + useContext. Adding a state library would be over-engineering."],
          ["No Tailwind CSS", "Plain scoped CSS classes in index.css are easier to read and debug for developers new to the codebase."],
          ["Google Maps only (not Leaflet)", "Leaflet is installed but not used in production. Google Maps is chosen for its Places API integration."],
          ["window.google polling (not double useJsApiLoader)", "Prevents the “SDK already loaded” crash when multiple components need Google Maps."],
          ["allorigins.win CORS proxy", "The alislam.org RSS feed does not send CORS headers, so the browser blocks direct requests. The proxy adds the necessary headers."],
          ["localStorage for onboarding", "Simple, zero-backend persistence. The key amjn_onboarded_v1 ensures the splash only shows once per browser."],
          ["Desktop detection for Qiblah", "DeviceOrientationEvent does not fire on laptops/desktops. Detecting the device type early prevents the compass from appearing stuck."],
        ]
      ),
      gap(200),

      // Final
      divider(),
      new Paragraph({
        children: [
          new TextRun({ text: "AMJN Mosque Locator — Developer Handbook  |  Ahmadiyya Muslim Jamaʿat Nigeria  |  ", font: "Arial", size: 18, color: "9CA3AF" }),
          new TextRun({ text: "ahmadiyya.ng", font: "Arial", size: 18, color: ACCENT }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 0 },
      }),
    ],
  }],
});

Packer.toBuffer(doc).then((buffer) => {
  const out = path.join(__dirname, "AMJN-Mosque-Locator-Handbook.docx");
  fs.writeFileSync(out, buffer);
  console.log("✅  Handbook written to:", out);
}).catch((err) => {
  console.error("❌  Error generating handbook:", err.message);
});
