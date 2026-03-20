<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/7f3d3183-128b-4a86-9851-bde1cf586d04

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`



# RF Microwave Switch PDF Generation Tool
A professional tool designed to extract data from raw RF microwave switch PDF datasheets, apply standardized naming conventions, and generate customized, industry-compliant PDF documents for individual product variants.

## Overview
This application is tailored for processing RF microwave switch product documentation (e.g., SPDT/SP6T/DPDT series). It automates the extraction of critical product parameters (frequency ranges, connector types, mechanical specifications) from raw technical manuals, enforces a strict naming convention, and generates structured, professional PDF datasheets with consistent formatting, inherited frequency band data, and standardized metadata.

### Key Features
- **Automated Data Extraction**: Extracts RF specifications, mechanical outlines, control interfaces, and mounting styles from raw PDFs using AI-powered vision analysis
- **Hierarchical Frequency Inheritance**: Implements "upward inheritance" for frequency sub-bands (e.g., DC50 products inherit all sub-bands from DC18/DC40 products)
- **Standardized Naming Convention**: Generates product IDs following a strict format (e.g., `SPDT-18-SMA-R-S-H`)
- **Professional PDF Layout**: Includes consistent headers/footers with brand assets, structured RF specification tables, and ordering information sections
- **Error Handling**: Robust fallbacks for missing data, detailed progress feedback, and descriptive error reporting
- **Multi-Variant Support**: Automatically generates separate PDFs for each combination of frequency range, connector type, interface, and mounting style

## Naming Convention
The product ID follows a strict, human-readable format:  
`[Series]-[Frequency]-[Connector]-[Type]-[Interface]-[Mounting]`

| Field | Description | Values/Examples |
|-------|-------------|-----------------|
| Series | Switch type (mapped from RF codes) | RF12→SPDT, RF16→SP6T, RF18→SP8T, RF1A→SP10T, RF1C→SP12T, RF22→DPDT, RF23→DP3T |
| Frequency | Maximum frequency (extracted from DC[X] GHz) | 18 (DC18), 40 (DC40), 50 (DC50) |
| Connector | RF connector type (unified to last table entry) | SMA, 2.92, 2.4 |
| Type | Switch technology type | R (Reflective), A (Absorptive), W (Power) |
| Interface | Control terminal interface | S (Solder Pin), DS (D-Sub 9) |
| Mounting | Mechanical mounting style | H (Horizontal), V (Vertical with flange) |

### Example
`SP6T-40-2.92-R-DS-V`  
- Series: SP6T (RF16)  
- Frequency: 40GHz (DC40)  
- Connector: 2.92mm  
- Type: Reflective  
- Interface: D-Sub 9  
- Mounting: Vertical with flange

## Technical Implementation
### Core Functionality
1. **PDF Parsing**: Uses PDF.js to render and extract pages/images from raw technical manuals
2. **AI-Powered Extraction**: Leverages Gemini 3.1 Pro Preview for:
   - RF specification table extraction (frequency bands, insertion loss, isolation, power, impedance)
   - Mechanical outline detection and cropping
   - Product type/interface/mounting classification
3. **Data Processing**:
   - Enforces frequency inheritance logic for cumulative sub-band data
   - Unifies connector type across specification tables
   - Validates and sanitizes extracted data (removes non-ASCII characters, fixes encoding issues)
4. **PDF Generation**:
   - Dynamic layout with brand headers/footers (logo.png, top.png, bottom.png)
   - Structured tables with inherited frequency sub-bands
   - Ordering information section with naming convention explanation
   - Sequential PDF generation with anti-duplication logic

### Error Handling & Optimization
- Memory optimization (image scaling, reduced JPEG quality)
- Progress feedback for all processing stages
- Fallback mechanisms for missing data/outlines
- Detailed console error reporting (F12 for debugging)
- Duplicate prevention for interface/mounting combinations

## Usage Instructions
1. **Upload Brand Assets**: Add logo.png, top.png, and bottom.png for consistent header/footer branding
2. **Upload Raw PDF**: Select the technical manual PDF (e.g., "High Reliability RF Microwave Switching Technical Manual 2025V1")
3. **Process PDF**:
   - The tool will extract RF specifications, mechanical outlines, and product metadata
   - It automatically identifies product variants (frequency/connector/interface/mounting combinations)
   - Generates individual PDFs for each variant following the naming convention
4. **Review Output**:
   - Verify extracted data accuracy (RF tables, frequency inheritance)
   - Check naming convention compliance
   - Confirm PDF layout and branding consistency

## Known Improvements & Fixes
### Resolved Issues
- Fixed garbled text/encoding errors (strict English-only extraction, non-ASCII sanitization)
- Corrected frequency extraction (ignores sub-band numbers for main product ID)
- Implemented proper frequency inheritance (DC40 inherits DC18 sub-bands, DC50 inherits DC40/DC18)
- Fixed duplicate PDF generation (deduplication for interface/mounting combinations)
- Resolved "no response" issues (memory optimization, AI model upgrade, progress feedback)
- Corrected connector column unification (uses last table entry for all rows)

### Current Features
- Automatic series mapping (RF codes → standard series names)
- Unified connector type in RF specification tables
- Ordering information section with naming convention explanation
- Multi-variant PDF generation (one per frequency/connector/interface/mounting combination)
- Professional English translation of Chinese source content
- Robust error handling for corrupted PDFs/missing data

## Troubleshooting
### Common Issues
1. **No Response During Processing**:
   - Check browser console (F12) for error messages
   - Verify PDF is not corrupted (test with smaller PDFs first)
   - Ensure stable internet connection (AI extraction requires API access)
2. **Incorrect Naming**:
   - Verify source PDF contains clear product type/RF code mapping
   - Check connector type extraction (last row of RF specification table)
3. **Missing Data in Tables**:
   - Ensure raw PDF has readable RF specification tables
   - Check AI extraction logs for table parsing errors
4. **Garbled Text**:
   - Source PDF may have mixed Chinese/English content (tool auto-translates to English)
   - Verify sanitization layer is active (removes non-ASCII characters)

### Debugging
- Enable browser developer tools (F12) to view progress logs and error messages
- Check AI extraction response for incomplete/corrupted data
- Verify all brand assets are correctly formatted (PNG, correct dimensions)

## Dependencies
- PDF.js for PDF rendering/extraction
- Gemini 3.1 Pro Preview for AI-powered data extraction
- PDF generation library for dynamic document creation
- TypeScript for type safety and error reduction

## Notes
- The tool is optimized for "High Reliability RF Microwave Switching Technical Manual 2025V1" format PDFs
- Frequency inheritance logic is specifically designed for DC18 → DC40 → DC50 band progression
- All generated PDFs include:
  - Standardized headers/footers with brand images
  - Complete RF specification tables with inherited sub-bands
  - Mechanical outline images (or placeholders)
  - Ordering information with naming convention explanation
  - Sanitized, English-only content (no encoding/garbled text issues)
