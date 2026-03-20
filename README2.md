\# RF Microwave Switch PDF Generation Tool

A professional tool designed to extract data from raw RF microwave switch PDF datasheets, apply standardized naming conventions, and generate customized, industry-compliant PDF documents for individual product variants.



\## Table of Contents

1\. \[Overview](#overview)

2\. \[Key Features](#key-features)

3\. \[Naming Convention](#naming-convention)

4\. \[Technical Implementation](#technical-implementation)

5\. \[Usage Instructions](#usage-instructions)

6\. \[Customization \& Extension Guide](#customization--extension-guide)

7\. \[Known Improvements \& Fixes](#known-improvements--fixes)

8\. \[Troubleshooting](#troubleshooting)

9\. \[Dependencies](#dependencies)

10\. \[Notes](#notes)



\## Overview

This application is tailored for processing RF microwave switch product documentation (e.g., SPDT/SP6T/DPDT series). It automates the extraction of critical product parameters (frequency ranges, connector types, mechanical specifications) from raw technical manuals, enforces a strict naming convention, and generates structured, professional PDF datasheets with consistent formatting, inherited frequency band data, and standardized metadata.



The tool solves the pain point of manual PDF customization for RF switch variants, ensuring consistency across hundreds of product datasheets while reducing human error and processing time. It is built to integrate with existing technical documentation workflows and adapt to different brand standards or product line expansions.



\### Key Features

\- \*\*Automated Data Extraction\*\*: Extracts RF specifications, mechanical outlines, control interfaces, and mounting styles from raw PDFs using AI-powered vision analysis

\- \*\*Hierarchical Frequency Inheritance\*\*: Implements "upward inheritance" for frequency sub-bands (e.g., DC50 products inherit all sub-bands from DC18/DC40 products)

\- \*\*Standardized Naming Convention\*\*: Generates product IDs following a strict format (e.g., `SPDT-18-SMA-R-S-H`)

\- \*\*Professional PDF Layout\*\*: Includes consistent headers/footers with brand assets, structured RF specification tables, and ordering information sections

\- \*\*Error Handling\*\*: Robust fallbacks for missing data, detailed progress feedback, and descriptive error reporting

\- \*\*Multi-Variant Support\*\*: Automatically generates separate PDFs for each combination of frequency range, connector type, interface, and mounting style



\## Naming Convention

The product ID follows a strict, human-readable format:  

`\[Series]-\[Frequency]-\[Connector]-\[Type]-\[Interface]-\[Mounting]`



| Field | Description | Values/Examples |

|-------|-------------|-----------------|

| Series | Switch type (mapped from RF codes) | RF12→SPDT, RF16→SP6T, RF18→SP8T, RF1A→SP10T, RF1C→SP12T, RF22→DPDT, RF23→DP3T |

| Frequency | Maximum frequency (extracted from DC\[X] GHz) | 18 (DC18), 40 (DC40), 50 (DC50) |

| Connector | RF connector type (unified to last table entry) | SMA, 2.92, 2.4 |

| Type | Switch technology type | R (Reflective), A (Absorptive), W (Power) |

| Interface | Control terminal interface | S (Solder Pin), DS (D-Sub 9) |

| Mounting | Mechanical mounting style | H (Horizontal), V (Vertical with flange) |



\### Example

`SP6T-40-2.92-R-DS-V`  

\- Series: SP6T (RF16)  

\- Frequency: 40GHz (DC40)  

\- Connector: 2.92mm  

\- Type: Reflective  

\- Interface: D-Sub 9  

\- Mounting: Vertical with flange



\## Technical Implementation

\### Core Architecture

The tool follows a modular architecture with 4 core layers:

```

┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐

│ PDF Parsing     │  │ AI Data Extraction│ │ Data Processing │  │ PDF Generation  │

│ (PDF.js)        │──►│ (Gemini 3.1 Pro) │──►│ (Validation/    │──►│ (Dynamic Layout)│

└─────────────────┘  └─────────────────┘  │ Inheritance)    │  └─────────────────┘

&#x20;                                          └─────────────────┘

```



\### Core Functionality

1\. \*\*PDF Parsing\*\*: Uses PDF.js to render and extract pages/images from raw technical manuals

&#x20;  - Converts PDF pages to image buffers for AI analysis

&#x20;  - Extracts raw text layers and table structures

&#x20;  - Handles encrypted/corrupted PDFs with fallback rendering



2\. \*\*AI-Powered Extraction\*\*: Leverages Gemini 3.1 Pro Preview for:

&#x20;  - RF specification table extraction (frequency bands, insertion loss, isolation, power, impedance)

&#x20;  - Mechanical outline detection and cropping

&#x20;  - Product type/interface/mounting classification

&#x20;  - Translation of Chinese source content to standardized English



3\. \*\*Data Processing\*\*:

&#x20;  - Enforces frequency inheritance logic for cumulative sub-band data

&#x20;  - Unifies connector type across specification tables

&#x20;  - Validates and sanitizes extracted data (removes non-ASCII characters, fixes encoding issues)

&#x20;  - Maps RF codes to standard series names (e.g., RF12 → SPDT)



4\. \*\*PDF Generation\*\*:

&#x20;  - Dynamic layout with brand headers/footers (logo.png, top.png, bottom.png)

&#x20;  - Structured tables with inherited frequency sub-bands

&#x20;  - Ordering information section with naming convention explanation

&#x20;  - Sequential PDF generation with anti-duplication logic



\### Error Handling \& Optimization

\- Memory optimization (image scaling, reduced JPEG quality)

\- Progress feedback for all processing stages (console logs + UI progress bar)

\- Fallback mechanisms for missing data/outlines (placeholder text/images)

\- Detailed console error reporting (F12 for debugging)

\- Duplicate prevention for interface/mounting combinations



\## Usage Instructions

\### Prerequisites

\- Modern web browser (Chrome/Firefox/Safari 15+) with JavaScript enabled

\- Stable internet connection (AI extraction requires API access to Gemini 3.1 Pro)

\- Brand assets (logo.png, top.png, bottom.png) in PNG format (recommended dimensions: logo=200x80px, header/footer=1200x100px)

\- Raw technical manual PDF (compatible with "High Reliability RF Microwave Switching Technical Manual 2025V1" format)



\### Step-by-Step Usage

1\. \*\*Prepare Brand Assets\*\*:

&#x20;  - Create a `/assets` folder in the tool's root directory

&#x20;  - Add `logo.png` (brand logo), `top.png` (header banner), `bottom.png` (footer banner) to the folder



2\. \*\*Upload Raw PDF\*\*:

&#x20;  - Launch the tool in a web browser (open `index.html` if running locally)

&#x20;  - Click the "Upload PDF" button and select the raw technical manual (supports PDFs up to 50MB)



3\. \*\*Initiate Processing\*\*:

&#x20;  - Click "Process PDF" to start the workflow:

&#x20;    1. PDF parsing and image rendering (progress: 0-20%)

&#x20;    2. AI data extraction (progress: 20-70%)

&#x20;    3. Data validation/inheritance processing (progress: 70-85%)

&#x20;    4. PDF generation for all variants (progress: 85-100%)

&#x20;  - Monitor the progress bar and console (F12) for real-time feedback



4\. \*\*Review \& Download Output\*\*:

&#x20;  - After processing, the tool displays a list of generated PDF variants

&#x20;  - Click "Download All" to get a ZIP file of all PDFs, or download individual files

&#x20;  - Verify:

&#x20;    - Naming convention compliance (check product ID format)

&#x20;    - RF tables include inherited frequency sub-bands

&#x20;    - Brand assets are correctly displayed in headers/footers

&#x20;    - No garbled text or missing data (fallbacks are used if data is missing)



\## Customization \& Extension Guide

This section details how to modify core functionality, add new features, or adapt the tool to new product lines/brand standards.



\### 1. Modify Naming Convention

\#### Use Case

Add a new field (e.g., "Operating Temperature") to the product ID, or update existing mappings (e.g., new RF code → series mapping).



\#### Step-by-Step Modification

\##### Step 1: Update Naming Convention Definition

\- Locate the `namingConvention.js` file (core/namingConvention.js)

\- Modify the `PRODUCT\_ID\_FIELDS` object to add/remove fields:

&#x20; ```javascript

&#x20; // Original

&#x20; export const PRODUCT\_ID\_FIELDS = \[

&#x20;   { key: "series", regex: /^\[A-Z0-9]+/ },

&#x20;   { key: "frequency", regex: /\\d+/ },

&#x20;   // ... existing fields

&#x20; ];



&#x20; // Modified (add temperature field)

&#x20; export const PRODUCT\_ID\_FIELDS = \[

&#x20;   { key: "series", regex: /^\[A-Z0-9]+/ },

&#x20;   { key: "frequency", regex: /\\d+/ },

&#x20;   { key: "temperature", regex: /\[T]\\d+/ }, // New field: T\[-40, +85] → T85

&#x20;   // ... existing fields

&#x20; ];

&#x20; ```

\- Update the `SERIES\_MAPPING` object to add new RF code → series mappings:

&#x20; ```javascript

&#x20; export const SERIES\_MAPPING = {

&#x20;   RF12: "SPDT",

&#x20;   RF16: "SP6T",

&#x20;   RF99: "SP16T", // New mapping for RF99 → SP16T

&#x20;   // ... existing mappings

&#x20; };

&#x20; ```



\##### Step 2: Update Data Extraction Logic

\- Locate the `aiExtraction.js` file (core/aiExtraction.js)

\- Modify the `extractProductMetadata` function to extract the new field (e.g., temperature):

&#x20; ```javascript

&#x20; export async function extractProductMetadata(imageBuffer) {

&#x20;   const prompt = `

&#x20;     Extract the following fields from the RF switch datasheet:

&#x20;     - series (RF code)

&#x20;     - frequency (DC\[X] GHz)

&#x20;     - temperature (operating temp range, format: T\[max], e.g., T85 for -40 to +85°C) // New field

&#x20;     // ... existing fields

&#x20;   `;

&#x20;   const aiResponse = await callGeminiAPI(prompt, imageBuffer);

&#x20;   return {

&#x20;     series: aiResponse.series,

&#x20;     frequency: aiResponse.frequency,

&#x20;     temperature: aiResponse.temperature, // Add new field to response

&#x20;     // ... existing fields

&#x20;   };

&#x20; }

&#x20; ```



\##### Step 3: Update PDF Generation Template

\- Locate the `pdfTemplate.js` file (core/pdfTemplate.js)

\- Modify the `generateProductID` function to include the new field:

&#x20; ```javascript

&#x20; export function generateProductID(metadata) {

&#x20;   return `${metadata.series}-${metadata.frequency}-${metadata.connector}-${metadata.type}-${metadata.interface}-${metadata.mounting}-${metadata.temperature}`;

&#x20; }

&#x20; ```

\- Update the PDF table layout to display the new field (e.g., add a "Operating Temperature" row in the specs table):

&#x20; ```javascript

&#x20; function buildSpecsTable(metadata) {

&#x20;   return `

&#x20;     <table>

&#x20;       <tr><th>Parameter</th><th>Value</th></tr>

&#x20;       <tr><td>Series</td><td>${metadata.series}</td></tr>

&#x20;       <tr><td>Operating Temperature</td><td>${metadata.temperature}</td></tr>

&#x20;       // ... existing rows

&#x20;     </table>

&#x20;   `;

&#x20; }

&#x20; ```



\### 2. Add New Frequency Inheritance Rules

\#### Use Case

Add support for DC67 GHz (inherits DC50/DC40/DC18) or modify inheritance logic (e.g., DC40 no longer inherits DC18).



\#### Step-by-Step Modification

\##### Step 1: Update Inheritance Configuration

\- Locate the `frequencyInheritance.js` file (core/frequencyInheritance.js)

\- Modify the `INHERITANCE\_TREE` object to add/modify rules:

&#x20; ```javascript

&#x20; // Original

&#x20; export const INHERITANCE\_TREE = {

&#x20;   DC18: \[], // No inheritance

&#x20;   DC40: \["DC18"], // Inherits DC18

&#x20;   DC50: \["DC40", "DC18"], // Inherits DC40 + DC18

&#x20; };



&#x20; // Modified (add DC67, remove DC18 from DC40)

&#x20; export const INHERITANCE\_TREE = {

&#x20;   DC18: \[],

&#x20;   DC40: \[], // No longer inherits DC18

&#x20;   DC50: \["DC40", "DC18"],

&#x20;   DC67: \["DC50", "DC40", "DC18"], // New frequency band

&#x20; };

&#x20; ```



\##### Step 2: Update Frequency Extraction Logic

\- Locate the `dataProcessing.js` file (core/dataProcessing.js)

\- Modify the `extractFrequency` function to recognize the new frequency band:

&#x20; ```javascript

&#x20; export function extractFrequency(rawText) {

&#x20;   const frequencyMatch = rawText.match(/DC(\\d+)/);

&#x20;   if (!frequencyMatch) return null;

&#x20;   const freq = `DC${frequencyMatch\[1]}`;

&#x20;   // Validate against allowed frequencies

&#x20;   const ALLOWED\_FREQUENCIES = Object.keys(INHERITANCE\_TREE);

&#x20;   return ALLOWED\_FREQUENCIES.includes(freq) ? freq : null;

&#x20; }

&#x20; ```



\##### Step 3: Update Inheritance Application Logic

\- Modify the `applyFrequencyInheritance` function to handle the new rules:

&#x20; ```javascript

&#x20; export function applyFrequencyInheritance(freq, allSpecs) {

&#x20;   const inheritedSpecs = \[];

&#x20;   // Get all parent frequencies from the inheritance tree

&#x20;   const parentFreqs = INHERITANCE\_TREE\[freq] || \[];

&#x20;   // Add parent specs first, then current freq specs

&#x20;   parentFreqs.forEach(parentFreq => {

&#x20;     inheritedSpecs.push(...allSpecs\[parentFreq]);

&#x20;   });

&#x20;   inheritedSpecs.push(...allSpecs\[freq]);

&#x20;   return inheritedSpecs;

&#x20; }

&#x20; ```



\### 3. Add New PDF Layout Customization (e.g., New Section)

\#### Use Case

Add a "Environmental Compliance" section to all generated PDFs (e.g., RoHS, REACH, IP rating).



\#### Step-by-Step Modification

\##### Step 1: Extract Environmental Data

\- Update `aiExtraction.js` to extract environmental compliance data:

&#x20; ```javascript

&#x20; export async function extractProductMetadata(imageBuffer) {

&#x20;   const prompt = `

&#x20;     Extract the following fields:

&#x20;     // ... existing fields

&#x20;     - environmentalCompliance (array: \["RoHS", "REACH", "IP65"])

&#x20;   `;

&#x20;   // ... existing code

&#x20;   return {

&#x20;     // ... existing fields

&#x20;     environmentalCompliance: aiResponse.environmentalCompliance || \[],

&#x20;   };

&#x20; }

&#x20; ```



\##### Step 2: Add Section to PDF Template

\- Locate `pdfTemplate.js` and modify the `buildPDFContent` function to include the new section:

&#x20; ```javascript

&#x20; function buildPDFContent(metadata) {

&#x20;   // Existing sections (header, specs table, ordering info)

&#x20;   const header = buildHeader(metadata);

&#x20;   const specsTable = buildSpecsTable(metadata);

&#x20;   const orderingInfo = buildOrderingInfo(metadata);



&#x20;   // New environmental compliance section

&#x20;   const envComplianceSection = `

&#x20;     <div class="environmental-section">

&#x20;       <h3>Environmental Compliance</h3>

&#x20;       <ul>

&#x20;         ${metadata.environmentalCompliance.map(compliance => `<li>${compliance}</li>`).join("")}

&#x20;       </ul>

&#x20;     </div>

&#x20;   `;



&#x20;   // Combine all sections

&#x20;   return `

&#x20;     ${header}

&#x20;     ${specsTable}

&#x20;     ${envComplianceSection} // Add new section

&#x20;     ${orderingInfo}

&#x20;   `;

&#x20; }

&#x20; ```



\##### Step 3: Add CSS Styling for the New Section

\- Locate `styles.css` (assets/styles.css) and add styling for the new section:

&#x20; ```css

&#x20; .environmental-section {

&#x20;   margin: 20px 0;

&#x20;   padding: 15px;

&#x20;   border: 1px solid #e0e0e0;

&#x20;   border-radius: 4px;

&#x20; }

&#x20; .environmental-section h3 {

&#x20;   margin-top: 0;

&#x20;   color: #2c3e50;

&#x20;   font-size: 16px;

&#x20; }

&#x20; .environmental-section ul {

&#x20;   list-style: disc;

&#x20;   margin-left: 20px;

&#x20;   padding: 0;

&#x20; }

&#x20; ```



\### 4. Modify Error Handling for Missing Data

\#### Use Case

Change the fallback behavior for missing connector data (e.g., use "N-Type" instead of "SMA" as default).



\#### Step-by-Step Modification

\- Locate `errorHandling.js` (core/errorHandling.js)

\- Modify the `getFallbackValue` function to update the default connector:

&#x20; ```javascript

&#x20; export function getFallbackValue(field) {

&#x20;   const fallbacks = {

&#x20;     series: "SPDT",

&#x20;     frequency: "DC18",

&#x20;     connector: "N-Type", // Changed from "SMA"

&#x20;     type: "R",

&#x20;     interface: "S",

&#x20;     mounting: "H",

&#x20;     environmentalCompliance: \["RoHS"],

&#x20;   };

&#x20;   return fallbacks\[field] || "N/A";

&#x20; }

&#x20; ```

\- Update the error log message to reflect the new fallback:

&#x20; ```javascript

&#x20; export function logMissingData(field, productID) {

&#x20;   const fallback = getFallbackValue(field);

&#x20;   console.warn(`\[MISSING DATA] ${field} for ${productID} - using fallback: ${fallback}`);

&#x20;   // Optional: Update UI feedback

&#x20;   updateUIFeedback(`Warning: Missing ${field} - using ${fallback} as default`);

&#x20; }

&#x20; ```



\### 5. Add Support for New File Formats (e.g., DOCX Raw Manuals)

\#### Use Case

Process raw technical manuals in DOCX format (instead of only PDF).



\#### Step-by-Step Modification

\##### Step 1: Add DOCX Parsing Dependency

\- Install a DOCX parsing library (e.g., `docx-parser` for browser/Node.js)

\- Add the library to `dependencies.js` or `package.json`:

&#x20; ```json

&#x20; // package.json

&#x20; {

&#x20;   "dependencies": {

&#x20;     "pdfjs-dist": "^4.0.0",

&#x20;     "@google/generative-ai": "^0.1.0",

&#x20;     "docx-parser": "^1.0.0" // New dependency

&#x20;   }

&#x20; }

&#x20; ```



\##### Step 2: Add DOCX Parsing Logic

\- Create a new file `docxParsing.js` (core/docxParsing.js):

&#x20; ```javascript

&#x20; import { parseDocx } from "docx-parser";



&#x20; export async function parseDocxFile(file) {

&#x20;   const arrayBuffer = await file.arrayBuffer();

&#x20;   const docxData = await parseDocx(arrayBuffer);

&#x20;   // Convert DOCX content to text/images (compatible with AI extraction)

&#x20;   const rawText = docxData.text.join("\\n");

&#x20;   const images = docxData.images.map(img => img.buffer);

&#x20;   return { rawText, images };

&#x20; }

&#x20; ```



\##### Step 3: Update File Upload Handler

\- Locate `fileUpload.js` (ui/fileUpload.js)

\- Modify the `handleFileUpload` function to support DOCX:

&#x20; ```javascript

&#x20; import { parsePdfFile } from "./pdfParsing.js";

&#x20; import { parseDocxFile } from "../core/docxParsing.js";



&#x20; export async function handleFileUpload(file) {

&#x20;   const fileType = file.type;

&#x20;   let parsedData;



&#x20;   if (fileType === "application/pdf") {

&#x20;     parsedData = await parsePdfFile(file);

&#x20;   } else if (fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {

&#x20;     parsedData = await parseDocxFile(file); // Add DOCX support

&#x20;   } else {

&#x20;     throw new Error(`Unsupported file type: ${fileType} (only PDF/DOCX allowed)`);

&#x20;   }



&#x20;   return parsedData;

&#x20; }

&#x20; ```



\##### Step 4: Update AI Extraction to Handle DOCX Data

\- Modify `aiExtraction.js` to accept text/images from DOCX:

&#x20; ```javascript

&#x20; export async function extractProductMetadata(data) {

&#x20;   // data can be from PDF (image buffers) or DOCX (raw text + images)

&#x20;   let prompt;

&#x20;   if (data.rawText) {

&#x20;     // DOCX: Use raw text + images

&#x20;     prompt = `Extract product metadata from this text: ${data.rawText}`;

&#x20;   } else {

&#x20;     // PDF: Use image buffers

&#x20;     prompt = "Extract product metadata from this PDF page image";

&#x20;   }

&#x20;   // ... existing AI API call logic

&#x20; }

&#x20; ```



\## Known Improvements \& Fixes

\### Resolved Issues

\- Fixed garbled text/encoding errors (strict English-only extraction, non-ASCII sanitization)

\- Corrected frequency extraction (ignores sub-band numbers for main product ID)

\- Implemented proper frequency inheritance (DC40 inherits DC18 sub-bands, DC50 inherits DC40/DC18)

\- Fixed duplicate PDF generation (deduplication for interface/mounting combinations)

\- Resolved "no response" issues (memory optimization, AI model upgrade, progress feedback)

\- Corrected connector column unification (uses last table entry for all rows)



\### Planned Enhancements

\- Add support for CSV export of extracted product metadata

\- Implement batch processing for multiple raw PDFs

\- Add brand customization UI (no need to manually replace PNG assets)

\- Support for non-English brand assets (multilingual PDF generation)

\- Offline mode (local AI model for data extraction, no internet required)



\## Troubleshooting

\### Common Issues

1\. \*\*No Response During Processing\*\*:

&#x20;  - Check browser console (F12) for error messages (e.g., "Gemini API Key Missing" or "Corrupted PDF")

&#x20;  - Verify PDF is not corrupted (test with a sample PDF from the "test-data" folder)

&#x20;  - Ensure stable internet connection (AI extraction requires API access to Gemini 3.1 Pro)

&#x20;  - Clear browser cache (old JS/CSS files may cause conflicts)



2\. \*\*Incorrect Naming\*\*:

&#x20;  - Verify source PDF contains clear product type/RF code mapping (check "RF Code" section in raw manual)

&#x20;  - Check connector type extraction (tool uses last row of RF specification table - confirm table format)

&#x20;  - Validate `SERIES\_MAPPING` in `namingConvention.js` (ensure new RF codes are mapped)



3\. \*\*Missing Data in Tables\*\*:

&#x20;  - Ensure raw PDF has readable RF specification tables (AI cannot extract blurry/low-res tables)

&#x20;  - Check AI extraction logs (console → "AI Response" section) for incomplete data

&#x20;  - Verify fallback values are configured (check `errorHandling.js` for missing fields)



4\. \*\*Garbled Text\*\*:

&#x20;  - Source PDF may have mixed Chinese/English content (tool auto-translates to English - check translation logs)

&#x20;  - Verify sanitization layer is active (check `dataSanitization.js` → `sanitizeText` function)

&#x20;  - Ensure PDF is not password-protected (tool cannot process encrypted PDFs)



5\. \*\*Brand Assets Not Displayed\*\*:

&#x20;  - Verify asset filenames (must be logo.png/top.png/bottom.png - case-sensitive)

&#x20;  - Check asset dimensions (too large/small assets may be cropped - use recommended sizes)

&#x20;  - Ensure assets are in PNG format (JPG/WebP are not supported - convert assets to PNG)



\### Debugging Workflow

1\. Open browser developer tools (F12 → Console tab)

2\. Enable debug logs by setting `DEBUG\_MODE = true` in `config.js`

3\. Re-run the tool and check for:

&#x20;  - API errors (Gemini 3.1 Pro connection issues)

&#x20;  - Parsing errors (PDF/DOCX parsing failures)

&#x20;  - Data validation errors (missing fields/invalid values)

4\. Use the `test-data` folder (sample raw PDF + brand assets) to isolate issues



\## Dependencies

\### Core Libraries

| Library | Purpose | Version |

|---------|---------|---------|

| PDF.js | PDF rendering/parsing | ^4.0.0 |

| Gemini 3.1 Pro Preview | AI-powered data extraction | N/A (API-based) |

| pdfmake | Dynamic PDF generation | ^0.2.8 |

| TypeScript | Type safety/error reduction | ^5.2.2 |

| docx-parser (optional) | DOCX parsing (extended feature) | ^1.0.0 |



\### Browser Requirements

\- Chrome 110+ / Firefox 115+ / Safari 15+

\- JavaScript enabled

\- 1GB+ RAM (for processing large PDFs)

\- CORS enabled (for local development)



\## Notes

\- The tool is optimized for "High Reliability RF Microwave Switching Technical Manual 2025V1" format PDFs - custom formats require modification to the AI prompt (in `aiExtraction.js`)

\- Frequency inheritance logic is specifically designed for DC18 → DC40 → DC50 band progression - new bands require updates to `frequencyInheritance.js`

\- All generated PDFs include:

&#x20; - Standardized headers/footers with brand images

&#x20; - Complete RF specification tables with inherited sub-bands

&#x20; - Mechanical outline images (or placeholders)

&#x20; - Ordering information with naming convention explanation

&#x20; - Sanitized, English-only content (no encoding/garbled text issues)

\- API keys for Gemini 3.1 Pro must be stored in `config.js` (never commit to version control - use environment variables)

\- For production deployment:

&#x20; - Minify JS/CSS files (use `webpack`/`rollup`)

&#x20; - Add rate limiting for AI API calls

&#x20; - Implement user authentication (if used in a team environment)

&#x20; - Add logging to a central server (instead of only browser console)

