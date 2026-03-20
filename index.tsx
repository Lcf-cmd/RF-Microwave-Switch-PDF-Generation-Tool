
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";

// PDF.js worker setup
// @ts-ignore
const pdfjsLib = window.pdfjsLib;
if (pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

type AssetRole = 'main' | 'outline' | 'curve' | 'none';

interface ManualAsset {
  id: string;
  file: File;
  preview: string;
  role: AssetRole;
}

interface BatchItem {
  id: string;
  pdf: File;
  relativePath: string;
  assets: ManualAsset[];
  status: 'pending' | 'processing' | 'done' | 'error';
  error?: string;
}

interface TableData {
  title: string;
  headers: string[];
  rows: string[][];
}

interface OutlineInfo {
  controlInterface: string; // "焊针" or "D-Sub 9"
  mounting: string; // "卧式安装" or "立式安装带法兰盘"
  box: [number, number, number, number];
  page: number;
}

interface MajorProduct {
  connector: string;
  maxFrequency: string; // e.g. "18", "40", "50"
}

interface ExtractionResult {
  productId: string;
  productName: string;
  productType: string; // "反射型", "吸收型", "功率型"
  description: string;
  features: string[];
  majorProducts: MajorProduct[];
  specsTable?: TableData; // RF Specification
  controlLogic?: TableData;
  environmentalParams?: TableData;
  electricalTable?: TableData;
  absoluteMaxRatings?: TableData;
  truthTable?: TableData;
  outlines: OutlineInfo[];
  imageBoxes?: {
    main?: { page: number; box: [number, number, number, number] };
    curves?: { page: number; box: [number, number, number, number] }[];
  };
}

const prefixMap: Record<string, string> = {
  'RF12': 'SPDT',
  'RF16': 'SP6T',
  'RF18': 'SP8T',
  'RF1A': 'SP10T',
  'RF1C': 'SP12T',
  'RF22': 'DPDT',
  'RF23': 'DP3T',
};

const getMappedPrefix = (prefix: string) => {
  const upper = prefix.toUpperCase();
  for (const [key, val] of Object.entries(prefixMap)) {
    if (upper.includes(key)) return val;
  }
  return prefix;
};

const App = () => {
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState("");
  const [isBatchMode, setIsBatchMode] = useState(false);
  
  const [logo, setLogo] = useState<string | null>(localStorage.getItem('logo_png'));
  const [bottomImg, setBottomImg] = useState<string | null>(localStorage.getItem('bottom_png'));

  const [rawPdfs, setRawPdfs] = useState<File[]>([]);
  const [rawImages, setRawImages] = useState<File[]>([]);
  const [batchQueue, setBatchQueue] = useState<BatchItem[]>([]);
  const [singleAssets, setSingleAssets] = useState<ManualAsset[]>([]);

  const getNormalizedSubPath = (file: File, isPdf: boolean = false) => {
    const fullPath = (file as any).webkitRelativePath || file.name;
    const segments = fullPath.split('/');
    if (segments.length > 1) segments.shift(); 
    
    let path = segments.join('/');
    if (isPdf) {
      return path.replace(/\.pdf$/i, '');
    } else {
      segments.pop(); 
      return segments.join('/');
    }
  };

  useEffect(() => {
    if (rawPdfs.length > 0) {
      const newQueue: BatchItem[] = rawPdfs.map(pdf => {
        const pdfSubPath = getNormalizedSubPath(pdf, true);
        const matchedImages = rawImages.filter(img => {
          const imgParentPath = getNormalizedSubPath(img, false);
          return imgParentPath === pdfSubPath;
        });

        const assets: ManualAsset[] = matchedImages.map(img => {
          const name = img.name.toLowerCase();
          let role: AssetRole = 'curve';
          if (name.includes('main')) role = 'main';
          else if (name.includes('outline')) role = 'outline';
          return {
            id: Math.random().toString(36).substr(2, 9),
            file: img,
            preview: URL.createObjectURL(img),
            role
          };
        });

        return {
          id: Math.random().toString(36).substr(2, 9),
          pdf,
          relativePath: pdfSubPath,
          assets,
          status: 'pending'
        };
      });
      setBatchQueue(newQueue);
    }
  }, [rawPdfs, rawImages]);

  const handlePersistentAsset = (e: React.ChangeEvent<HTMLInputElement>, key: string, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target?.result as string;
        localStorage.setItem(key, base64);
        setter(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePdfFolderUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const pdfs = Array.from(files).filter((f: any) => f.name.toLowerCase().endsWith('.pdf')) as File[];
    setRawPdfs(pdfs);
  };

  const handleImageFolderUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const imgs = Array.from(files).filter((f: any) => /\.(png|jpe?g)$/i.test(f.name)) as File[];
    setRawImages(imgs);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const extractPagesAsImages = async (pdfFile: File): Promise<string[]> => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const images: string[] = [];
    // 限制 8 页以防负载过大
    for (let i = 1; i <= Math.min(pdf.numPages, 8); i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 }); // 略微降低缩放以平衡内存
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: context, viewport }).promise;
      images.push(canvas.toDataURL('image/jpeg', 0.85));
    }
    return images;
  };

  const cropImage = (base64: string, box: any): Promise<string | null> => {
    return new Promise((resolve) => {
      if (!box || !Array.isArray(box) || box.length !== 4) return resolve(null);
      const img = new Image();
      img.onload = () => {
        let [ymin, xmin, ymax, xmax] = box;
        
        // Add a small padding to the bottom to avoid cutting off labels/lines
        ymax = Math.min(1000, ymax + 30); 
        ymin = Math.max(0, ymin - 10);
        xmin = Math.max(0, xmin - 10);
        xmax = Math.min(1000, xmax + 10);

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        const width = (xmax - xmin) * img.width / 1000;
        const height = (ymax - ymin) * img.height / 1000;
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, (xmin * img.width / 1000), (ymin * img.height / 1000), width, height, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = base64;
    });
  };

  const sanitizeText = (text: string) => {
    if (!text) return "";
    return text
      .replace(/•/g, '-')
      .replace(/℃/g, 'degC').replace(/°C/g, 'degC')
      .replace(/uA/g, 'uA').replace(/µA/g, 'uA').replace(/µ/g, 'u')
      .replace(/Ω/g, 'Ohm').replace(/OHM/gi, 'Ohm')
      .replace(/±/g, '+/-').replace(/≤/g, '<=').replace(/≥/g, '>=')
      // Remove specific footnote markers often misread or merged
      .replace(/^["'“”][a-z]\s+/gi, '') 
      .replace(/\s+["'“”][a-z]$/gi, '')
      // Remove most non-printable and weird characters, keep only standard ASCII for PDF compatibility
      .replace(/[^\x20-\x7E\s]/g, '')
      .replace(/[ \t]+/g, ' ').replace(/[\r\v\f]/g, '').trim();
  };

  const cleanDescription = (text: string) => {
    if (!text) return "";
    return text
      .replace(/\*\*/g, '')
      .replace(/Description[:：]/i, '')
      .replace(/#{1,6}\s?/g, '')
      .replace(/`{1,3}/g, '')
      .replace(/^[ \t\n\*•-]+/gm, '')
      .replace(/\s+/g, ' ') // 强制将多个空格合并为一个，防止间距异常
      .replace(/\n{2,}/g, '\n\n')
      .trim();
  };

  const runSynthesis = async (pdfFile: File, assets: ManualAsset[]) => {
    const pageImages = await extractPagesAsImages(pdfFile);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const parts = [
      { text: `TASK: Extract Product Specs for RFecho.
      IMPORTANT: The source document is in Chinese. TRANSLATE ALL extracted text (Description, Features, Table Headers, Table Content) into professional English for the datasheet. Avoid any garbled characters.

      1. Identify Product Type: Look for "反射型" (Reflection), "吸收型" (Absorbent), or "功率型" (Power) in the header/title.
      2. Extract description and features (Translate to English).
      3. Identify Major Products: Look at the "Connectors" or "Frequency range" column in the RF Specification table. Identify each unique product variation based on Connector and its Maximum Frequency (e.g., "SMA DC-18", "2.92 DC-40", "2.4 DC-50").
      4. Extract Tables:
         - specsTable: The "RF Specification" table. Include all sub-frequency bands (e.g., DC-6, 6-12.4, 12.4-18, etc.).
         - controlLogic: The "Control Logic" or "Truth Table" if it's about logic levels.
         - electricalTable: The "Electrical Specification" (Voltage, Current, Speed, etc.).
         - environmentalParams: Temperature, Vibration, Shock, etc.
         - absoluteMaxRatings: Maximum power, voltage, etc.
         - truthTable: If there's a specific truth table for switching states.
      5. Identify Outline Variations: For each "Outline dimension" (外形图) image, extract the text immediately below it to find:
         - Control Interface: Translate to English (e.g., "Solder Pin" or "D-Sub 9").
         - Mounting: Translate to English (e.g., "Horizontal" or "Vertical with Flange").
         - Provide the bounding box for each outline image.
      6. imageBoxes: main photo (产品图片), curves (性能曲线).
      IMPORTANT: Ensure all extracted text is in English. If the source is Chinese, translate it accurately. Do not use placeholder characters or garbled text.
      Return JSON.` }
    ];
    pageImages.forEach(img => parts.push({ inlineData: { mimeType: "image/jpeg", data: img.split(',')[1] } } as any));

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productId: { type: Type.STRING },
            productName: { type: Type.STRING },
            productType: { type: Type.STRING },
            description: { type: Type.STRING },
            features: { type: Type.ARRAY, items: { type: Type.STRING } },
            majorProducts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  connector: { type: Type.STRING },
                  maxFrequency: { type: Type.STRING }
                }
              }
            },
            specsTable: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, headers: { type: Type.ARRAY, items: { type: Type.STRING } }, rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } } } },
            controlLogic: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, headers: { type: Type.ARRAY, items: { type: Type.STRING } }, rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } } } },
            environmentalParams: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, headers: { type: Type.ARRAY, items: { type: Type.STRING } }, rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } } } },
            electricalTable: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, headers: { type: Type.ARRAY, items: { type: Type.STRING } }, rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } } } },
            absoluteMaxRatings: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, headers: { type: Type.ARRAY, items: { type: Type.STRING } }, rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } } } },
            truthTable: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, headers: { type: Type.ARRAY, items: { type: Type.STRING } }, rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } } } },
            outlines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  controlInterface: { type: Type.STRING },
                  mounting: { type: Type.STRING },
                  page: { type: Type.NUMBER },
                  box: { type: Type.ARRAY, items: { type: Type.NUMBER } }
                }
              }
            },
            imageBoxes: {
              type: Type.OBJECT,
              properties: {
                main: { type: Type.OBJECT, properties: { page: { type: Type.NUMBER }, box: { type: Type.ARRAY, items: { type: Type.NUMBER } } } },
                curves: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { page: { type: Type.NUMBER }, box: { type: Type.ARRAY, items: { type: Type.NUMBER } } } } }
              }
            }
          },
          required: ["productId", "description", "features"]
        }
      }
    });

    const data: ExtractionResult = JSON.parse(response.text);

    // 顺序化处理 Base64 转换以防内存崩溃
    const processAssetsSequentially = async (role: AssetRole) => {
      const list = assets.filter(a => a.role === role);
      const results: string[] = [];
      for (const item of list) {
        results.push(await fileToBase64(item.file));
      }
      return results;
    };

    let finalMains = await processAssetsSequentially('main');
    let finalCurves = await processAssetsSequentially('curve');

    // 补充裁剪图片
    if (finalMains.length === 0 && data.imageBoxes?.main) {
      const main = await cropImage(pageImages[data.imageBoxes.main.page - 1] || pageImages[0], data.imageBoxes.main.box);
      if (main) finalMains.push(main);
    }
    if (finalCurves.length === 0 && data.imageBoxes?.curves) {
      for (const item of (data.imageBoxes.curves || [])) {
        const curve = await cropImage(pageImages[item.page - 1] || pageImages[0], item.box);
        if (curve) finalCurves.push(curve);
      }
    }

    // 处理 Outline Variations
    const processedOutlines: { img: string; info: OutlineInfo }[] = [];
    if (data.outlines && data.outlines.length > 0) {
      for (const outline of data.outlines) {
        const img = await cropImage(pageImages[outline.page - 1] || pageImages[0], outline.box);
        if (img) {
          processedOutlines.push({ img, info: outline });
        }
      }
    }

    // 如果没有提取到 outline，尝试使用手动上传的
    if (processedOutlines.length === 0) {
      const manualOutlines = await processAssetsSequentially('outline');
      manualOutlines.forEach(img => {
        processedOutlines.push({
          img,
          info: { controlInterface: '焊针', mounting: '卧式安装', page: 1, box: [0, 0, 0, 0] }
        });
      });
    }

    // 解析产品变体 (Frequency Ranges)
    const variations: any[] = [];
    if (data.majorProducts && data.majorProducts.length > 0 && data.specsTable && data.specsTable.rows) {
      const rows = data.specsTable.rows;
      const headers = data.specsTable.headers || [];
      const freqColIdx = headers.findIndex(h => h.toLowerCase().includes('frequency') || h.includes('频率'));
      const connColIdx = headers.findIndex(h => h.toLowerCase().includes('connector') || h.includes('连接器') || h.includes('接口'));

      data.majorProducts.forEach(major => {
        const connector = major.connector;
        const maxFreqStr = major.maxFrequency.replace(/[^0-9.]/g, '');
        const currentMax = parseFloat(maxFreqStr);
        
        let filteredRows = rows.map(r => [...r]); // Deep copy to avoid side effects
        if (freqColIdx !== -1) {
          filteredRows = filteredRows.filter(row => {
            const rowFreq = row[freqColIdx] || "";
            if (rowFreq.includes('~') || rowFreq.includes('-')) {
              const parts = rowFreq.split(/[~\-]/);
              const upper = parseFloat(parts[parts.length - 1].replace(/[^0-9.]/g, ''));
              return upper <= currentMax;
            }
            return true;
          });
        }

        // Unify connectors based on the last row
        if (connColIdx !== -1 && filteredRows.length > 0) {
          const lastConn = filteredRows[filteredRows.length - 1][connColIdx];
          filteredRows.forEach(row => {
            row[connColIdx] = lastConn;
          });
        }

        variations.push({
          frequency: maxFreqStr,
          connector: connector,
          rows: filteredRows
        });
      });
    } else {
      // Fallback logic if majorProducts extraction failed
      variations.push({ frequency: "18", connector: "SMA", rows: data.specsTable?.rows || [] });
    }

    // 为每个变体和每个外形生成 PDF
    for (const v of variations) {
      for (const o of processedOutlines) {
        generateFinalPDF(data, v, o, finalMains, finalCurves);
      }
    }
  };

  const startBatchProcess = async () => {
    if (!logo || !localStorage.getItem('top_png') || !bottomImg) {
      alert("Please upload brand assets first.");
      return;
    }
    setProcessing(true);
    const updatedQueue = [...batchQueue];
    for (let i = 0; i < updatedQueue.length; i++) {
      const item = updatedQueue[i];
      if (item.status === 'done') continue;
      updatedQueue[i] = { ...item, status: 'processing' };
      setBatchQueue([...updatedQueue]);
      setProgress(`Processing ${i + 1}/${updatedQueue.length}: ${item.pdf.name}`);
      try {
        await runSynthesis(item.pdf, item.assets);
        updatedQueue[i] = { ...item, status: 'done' };
      } catch (err: any) {
        updatedQueue[i] = { ...item, status: 'error', error: err.message };
      }
      setBatchQueue([...updatedQueue]);
    }
    setProcessing(false);
    setProgress("Batch Complete");
  };

  const processSingle = async (file: File) => {
    setProcessing(true);
    setProgress("Analyzing...");
    try {
      await runSynthesis(file, singleAssets);
      setProgress("Done");
    } catch (err) {
      alert("Process failed");
    } finally {
      setProcessing(false);
    }
  };

  const generateFinalPDF = (data: ExtractionResult, variation: any, outline: { img: string; info: OutlineInfo }, mainImgs: string[], curves: string[]) => {
    // @ts-ignore
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 18;

    // 计算产品 ID
    let rawBaseId = (data.productId || data.productName || "SWITCH").split(/[\s(（]/)[0].toUpperCase();
    const baseId = getMappedPrefix(rawBaseId);
    
    const type = (data.productType || "").toLowerCase();
    const typeCode = (type.includes('reflection') || type.includes('反射')) ? 'R' : 
                     (type.includes('absorbent') || type.includes('吸收')) ? 'A' : 
                     (type.includes('power') || type.includes('功率')) ? 'W' : 'R';
    
    const interfaceStr = (outline.info.controlInterface || "").toLowerCase();
    const interfaceCode = (interfaceStr.includes('d-sub') || interfaceStr.includes('9')) ? 'DS' : 'S';
    
    const mountStr = (outline.info.mounting || "").toLowerCase();
    const mountCode = (mountStr.includes('vertical') || mountStr.includes('立式')) ? 'V' : 'H';
    
    const finalProductId = `${baseId}-${variation.frequency}-${variation.connector}-${typeCode}-${interfaceCode}-${mountCode}`;

    const addHeaderFooter = () => {
      const hImg = localStorage.getItem('top_png');
      if (hImg) doc.addImage(hImg, 'PNG', 0, 0, pageWidth, 25);
      if (logo) {
        const props = doc.getImageProperties(logo);
        const ratio = props.width / props.height;
        const targetH = 13;
        const targetW = targetH * ratio;
        doc.addImage(logo, 'PNG', 10, 4, targetW, targetH);
      }
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 120);
      doc.text("Product Datasheet", pageWidth - margin, 11, { align: 'right' });
      doc.setFontSize(10);
      doc.setTextColor(194, 140, 45); 
      doc.setFont("helvetica", "bold");
      doc.text(`ID: ${sanitizeText(finalProductId)}`, pageWidth - margin, 18, { align: 'right' });
      if (bottomImg) doc.addImage(bottomImg, 'PNG', 0, pageHeight - 18, pageWidth, 18);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(80, 80, 80);
      const fx = pageWidth - margin;
      const fstart = pageHeight - 12;
      doc.text("RFecho is trademark of Ocean Microwave", fx, fstart, { align: 'right' });
      doc.text("All rights reserved.", fx, fstart + 3.5, { align: 'right' });
      doc.text("©RFecho 2025", fx, fstart + 7, { align: 'right' });
      doc.text("www.rfecho.com", margin, pageHeight - 8);
    };

    const getImageDimensions = (imgBase64: string, maxW: number, maxH: number) => {
      const props = doc.getImageProperties(imgBase64);
      const ratio = props.width / props.height;
      let w = props.width * 0.264; let h = props.height * 0.264;
      if (w > maxW) { w = maxW; h = w / ratio; }
      if (h > maxH) { h = maxH; w = h * ratio; }
      return { w, h, ratio };
    };

    addHeaderFooter();
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(60, 60, 60);
    const titleText = finalProductId;
    const splitTitle = doc.splitTextToSize(sanitizeText(titleText), pageWidth - (margin * 2));
    doc.text(splitTitle, margin, 42);

    if (mainImgs.length > 0) {
      const areaY = 60;
      const areaMaxH = 95;
      const areaMaxW = pageWidth - (margin * 2);
      const count = mainImgs.length;
      if (count === 1) {
        const { w, h } = getImageDimensions(mainImgs[0], 130, areaMaxH);
        doc.addImage(mainImgs[0], 'PNG', (pageWidth - w) / 2, areaY + (areaMaxH - h) / 2, w, h);
      } else {
        const spacing = 10;
        const itemMaxW = (areaMaxW - spacing) / 2;
        const items = mainImgs.slice(0, 4);
        items.forEach((img, idx) => {
          const row = Math.floor(idx / 2);
          const col = idx % 2;
          const { w, h } = getImageDimensions(img, itemMaxW, areaMaxH / 2 - 5);
          const x = margin + col * (itemMaxW + spacing) + (itemMaxW - w) / 2;
          const y = areaY + row * (areaMaxH / 2 + 5) + (areaMaxH / 2 - h) / 2;
          doc.addImage(img, 'PNG', x, y, w, h);
        });
      }
    }

    const bY = 175; 
    const colGap = 12; 
    const colW = (pageWidth - (margin * 2) - colGap) / 2;
    
    doc.setFontSize(13); doc.setFont("helvetica", "bold"); doc.setTextColor(100, 100, 100);
    doc.text("Features", margin, bY); doc.text("Description", margin + colW + colGap, bY);

    const resetBodyStyle = () => {
      doc.setFontSize(10); 
      doc.setFont("helvetica", "normal"); 
      doc.setTextColor(60, 60, 60);
      // @ts-ignore
      if(doc.setCharSpace) doc.setCharSpace(0); 
    };

    resetBodyStyle();
    let featY = bY + 8;
    const maxFeatY = pageHeight - 25;
    (data.features || []).slice(0, 15).forEach(f => {
      if (featY > maxFeatY) return;
      const lines = doc.splitTextToSize(`- ${sanitizeText(f)}`, colW);
      doc.text(lines, margin, featY, { align: 'left', lineHeightFactor: 1.3 });
      featY += (lines.length * 5) + 1.5; 
    });

    resetBodyStyle();
    let descText = cleanDescription(sanitizeText(data.description || ""));
    // Replace old prefix or generic name with the new full product ID
    const oldPrefixes = Object.keys(prefixMap);
    oldPrefixes.forEach(p => {
      const regex = new RegExp(p, 'gi');
      descText = descText.replace(regex, finalProductId);
    });
    // Also try to replace the raw base ID if it's different and not already replaced
    if (rawBaseId && rawBaseId !== baseId) {
      const regex = new RegExp(rawBaseId, 'gi');
      descText = descText.replace(regex, finalProductId);
    }

    const descLines = doc.splitTextToSize(descText, colW);
    // 限制描述高度，防止重叠
    const truncatedDesc = descLines.slice(0, 25);
    doc.text(truncatedDesc, margin + colW + colGap, bY + 8, { align: 'left', lineHeightFactor: 1.35 });

    doc.addPage(); addHeaderFooter();
    let currentY = 35;
    const renderTable = (table?: TableData, label?: string, rowsOverride?: string[][]) => {
      const rows = rowsOverride || table?.rows;
      if (!table || !rows || rows.length === 0) return;
      if (currentY > pageHeight - 55) { doc.addPage(); addHeaderFooter(); currentY = 35; }
      doc.setFontSize(12); doc.setFont("helvetica", "bold"); doc.setTextColor(40, 40, 40);
      doc.text(sanitizeText(table.title || label || ""), margin, currentY);
      // @ts-ignore
      doc.autoTable({
        startY: currentY + 4,
        head: [(table.headers || []).map(sanitizeText)],
        body: rows.map(r => (r || []).map(sanitizeText)),
        theme: 'striped',
        headStyles: { fillColor: [50, 50, 50], textColor: 255, fontSize: 9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 8.5, textColor: 50 },
        margin: { left: margin, right: margin },
      });
      // @ts-ignore
      currentY = doc.lastAutoTable.finalY + 12;
    };
    renderTable(data.specsTable, "RF Specification", variation.rows);
    renderTable(data.controlLogic, "Control Logic");
    renderTable(data.environmentalParams, "Environmental Specification");
    renderTable(data.electricalTable, "Electrical Specification");
    renderTable(data.truthTable, "Truth Table");
    renderTable(data.absoluteMaxRatings, "Absolute Maximum Ratings");

    if (outline.img) {
      if (currentY > pageHeight - 100) { doc.addPage(); addHeaderFooter(); currentY = 35; }
      doc.setFontSize(14); doc.setFont("helvetica", "bold");
      doc.text("Mechanical Outline", margin, currentY);
      currentY += 10;
      const { w, h } = getImageDimensions(outline.img, pageWidth - (margin * 2), pageHeight - currentY - 30);
      if (currentY + h > pageHeight - 25) { doc.addPage(); addHeaderFooter(); currentY = 35; }
      doc.addImage(outline.img, 'PNG', (pageWidth - w) / 2, currentY, w, h);
      
      // 添加外形描述
      currentY += h + 8;
      doc.setFontSize(10); doc.setFont("helvetica", "bold");
      doc.text(`Control Interface: ${outline.info.controlInterface}`, margin, currentY);
      doc.text(`Mounting: ${outline.info.mounting}`, margin + 80, currentY);
      currentY += 15;
    }

    if (curves.length > 0) {
      doc.addPage(); addHeaderFooter();
      doc.setFontSize(14); doc.setFont("helvetica", "bold");
      doc.text("Performance Data", margin, 35);
      let cY = 45; 
      const cGap = 10; 
      const colWidth = (pageWidth - (margin * 2) - cGap) / 2;
      
      curves.forEach((c, idx) => {
        const props = doc.getImageProperties(c);
        const aspect = props.width / props.height;
        const targetW = colWidth;
        const targetH = targetW / aspect;

        if (cY + targetH > pageHeight - 30) {
          doc.addPage();
          addHeaderFooter();
          cY = 35;
        }

        const x = margin + (idx % 2) * (colWidth + cGap);
        doc.addImage(c, 'PNG', x, cY, targetW, targetH);
        
        if (idx % 2 === 1 || idx === curves.length - 1) {
          cY += targetH + cGap;
        }
      });
    }

    // Naming Rule Explanation
    doc.addPage();
    addHeaderFooter();
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 40, 40);
    doc.text("Ordering Information", margin, 40);

    doc.setFontSize(28);
    doc.setTextColor(194, 140, 45);
    doc.text(finalProductId, margin, 60);

    const ruleY = 80;
    const parts = finalProductId.split('-');
    const ruleDetails = [
      { label: "Series", desc: `${parts[0]} Series Switch` },
      { label: "Frequency", desc: `Max Frequency up to ${parts[1]} GHz` },
      { label: "Connector", desc: `${parts[2]} RF Connectors` },
      { label: "Type", desc: parts[3] === 'R' ? "Reflective Type" : parts[3] === 'A' ? "Absorptive Type" : "Power Type" },
      { label: "Interface", desc: parts[4] === 'DS' ? "D-Sub 9 Control Interface" : "Solder Pin Control Interface" },
      { label: "Mounting", desc: parts[5] === 'V' ? "Vertical Mounting with Flange" : "Horizontal Mounting" }
    ];

    let currentRuleY = ruleY;
    ruleDetails.forEach(detail => {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(60, 60, 60);
      doc.text(`${detail.label}:`, margin, currentRuleY);
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(detail.desc, margin + 35, currentRuleY);
      currentRuleY += 10;
    });

    doc.save(`${sanitizeText(finalProductId)}_RFecho.pdf`);
  };

  return (
    <div className="max-w-7xl mx-auto p-10 font-sans text-slate-900 bg-white min-h-screen">
      <header className="mb-14 flex justify-between items-center border-b pb-8 border-slate-100">
        <div className="flex-1">
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter italic uppercase flex items-center">
            RFecho Builder 
            <span className="bg-emerald-500 text-white text-[10px] font-bold not-italic px-3 py-1 rounded-full ml-4 tracking-normal uppercase">Robust v6.6</span>
          </h1>
          <p className="text-slate-400 font-semibold mt-2 tracking-wide uppercase">Industrial Synthesis Engine</p>
        </div>
        <div className="flex items-center gap-4">
            <button onClick={() => setIsBatchMode(!isBatchMode)} className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border transition-colors ${isBatchMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
                {isBatchMode ? 'Switch to Single Mode' : 'Switch to Bulk Mode'}
            </button>
            <StatusBadge label="Assets" active={!!logo && !!bottomImg} />
        </div>
      </header>
      
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
        <div className="lg:col-span-4 space-y-8">
          <section className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200">
            <h2 className="text-[10px] font-black mb-6 text-slate-400 uppercase tracking-widest">Master Identity</h2>
            <AssetInput label="Logo" onChange={(e) => handlePersistentAsset(e, 'logo_png', setLogo)} active={!!logo} preview={logo} />
            <AssetInput label="Header Bg" onChange={(e) => handlePersistentAsset(e, 'top_png', () => {})} active={!!localStorage.getItem('top_png')} preview={localStorage.getItem('top_png')} />
            <AssetInput label="Footer Bg" onChange={(e) => handlePersistentAsset(e, 'bottom_png', setBottomImg)} active={!!bottomImg} preview={bottomImg} />
          </section>

          {isBatchMode ? (
            <section className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bulk Sync</h2>
                <button 
                  onClick={() => { setRawPdfs([]); setRawImages([]); setBatchQueue([]); }}
                  className="text-[9px] font-black text-rose-500 uppercase hover:text-rose-600 transition-colors"
                >
                  Clear All
                </button>
              </div>
              <div className="space-y-4 mb-6">
                <label className="group block w-full py-6 px-4 bg-white border-2 border-dashed border-slate-200 rounded-3xl text-center cursor-pointer hover:border-slate-900 transition-all">
                    <span className="text-xs font-black text-slate-600 group-hover:text-slate-900 uppercase">1. Select PDF Folder</span>
                    <input type="file" {...({ webkitdirectory: "", directory: "" } as any)} multiple className="hidden" onChange={handlePdfFolderUpload} />
                </label>
                <label className="group block w-full py-6 px-4 bg-white border-2 border-dashed border-slate-200 rounded-3xl text-center cursor-pointer hover:border-amber-500 transition-all">
                    <span className="text-xs font-black text-slate-600 group-hover:text-amber-600 uppercase">2. Select Image Folder</span>
                    <input type="file" {...({ webkitdirectory: "", directory: "" } as any)} multiple className="hidden" onChange={handleImageFolderUpload} />
                </label>
              </div>
              <div className="max-h-[350px] overflow-y-auto space-y-3">
                {batchQueue.map(item => (
                  <div key={item.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex justify-between items-center shadow-sm">
                    <div className="min-w-0 pr-4 flex-1">
                      <p className="text-[10px] font-black truncate text-slate-800 uppercase">{item.pdf.name}</p>
                      <p className="text-[8px] font-bold text-slate-400 truncate mt-0.5">{item.relativePath}</p>
                      <p className={`text-[9px] font-bold ${item.assets.length > 0 ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {item.assets.length} Assets Found
                      </p>
                      {item.error && (
                        <p className="text-[8px] font-bold text-rose-500 mt-1 line-clamp-1" title={item.error}>
                          Error: {item.error}
                        </p>
                      )}
                    </div>
                    <div className={`text-[8px] font-black uppercase px-2 py-1 rounded shrink-0 ${
                      item.status === 'done' ? 'bg-emerald-100 text-emerald-600' : 
                      item.status === 'error' ? 'bg-rose-100 text-rose-600' :
                      item.status === 'processing' ? 'bg-amber-100 text-amber-600 animate-pulse' :
                      'bg-slate-100 text-slate-400'
                    }`}>
                      {item.status}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
             <section className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Single Match</h2>
                <button 
                  onClick={() => setSingleAssets([])}
                  className="text-[9px] font-black text-rose-500 uppercase hover:text-rose-600 transition-colors"
                >
                  Clear All
                </button>
              </div>
              <label className="group block w-full py-5 px-6 bg-white border-2 border-dashed border-slate-200 rounded-2xl text-center cursor-pointer hover:border-slate-900 transition-all mb-4">
                  <span className="text-xs font-black text-slate-600 group-hover:text-slate-900 uppercase">+ Add Assets</span>
                  <input type="file" multiple className="hidden" onChange={(e) => {
                    const files = Array.from(e.target.files || []) as File[];
                    setSingleAssets(prev => [...prev, ...files.map((f: File = {} as File) => ({
                        id: Math.random().toString(36).substr(2, 9),
                        file: f,
                        preview: URL.createObjectURL(f),
                        role: f.name.includes('main') ? 'main' : f.name.includes('outline') ? 'outline' : 'curve'
                    } as ManualAsset))]);
                  }} />
              </label>
              <div className="max-h-[300px] overflow-y-auto space-y-2">
                {singleAssets.map(a => (
                  <div key={a.id} className="bg-white p-2 rounded-xl flex gap-3 items-center border border-slate-100 group">
                    <img src={a.preview} className="w-8 h-8 rounded object-cover" />
                    <select className="text-[9px] font-bold bg-slate-50 p-1 rounded flex-1" value={a.role} onChange={(e) => setSingleAssets(s => s.map(x => x.id === a.id ? {...x, role: e.target.value as any} : x))}>
                      <option value="main">Main Photo</option>
                      <option value="outline">Outline</option>
                      <option value="curve">Curve</option>
                    </select>
                    <button 
                      onClick={() => setSingleAssets(s => s.filter(x => x.id !== a.id))}
                      className="text-slate-300 hover:text-rose-500 transition-colors p-1"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    </button>
                  </div>
                ))}
              </div>
             </section>
          )}
        </div>

        <div className="lg:col-span-8">
          <section className="bg-slate-900 p-24 rounded-[4.5rem] shadow-2xl text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-slate-800 via-transparent to-transparent opacity-50"></div>
            <div className="relative z-10">
                <h2 className="text-6xl font-black mb-6 text-white tracking-tighter italic uppercase">
                  {isBatchMode ? 'Batch Core' : 'Reconstruct'}
                </h2>
                <p className="text-slate-400 mb-12 max-w-lg mx-auto text-sm font-medium leading-relaxed uppercase tracking-wide">
                  Memory optimized for high-volume assets. Automatic pagination handles complex data and unlimited curves.
                </p>
                {isBatchMode ? (
                  <button onClick={startBatchProcess} disabled={processing || batchQueue.length === 0} className={`inline-flex items-center justify-center px-16 py-7 rounded-3xl font-black text-xl transition-all transform hover:scale-[1.02] active:scale-95 shadow-2xl ${processing ? 'bg-slate-800 text-slate-500' : 'bg-white text-slate-900'}`}>
                    {processing ? progress : `START BATCH (${batchQueue.length})`}
                  </button>
                ) : (
                  <label className={`inline-flex items-center justify-center px-16 py-7 rounded-3xl font-black text-xl transition-all transform hover:scale-[1.02] active:scale-95 cursor-pointer shadow-2xl ${processing ? 'bg-slate-800 text-slate-500' : 'bg-white text-slate-900 hover:bg-slate-100'}`}>
                      {processing ? progress : 'ANALYZE & BUILD'}
                      <input type="file" accept=".pdf" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) processSingle(file); }} disabled={processing} />
                  </label>
                )}
                {processing && (
                  <div className="mt-8 flex justify-center">
                    <div className="w-64 h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 animate-[shimmer_2s_infinite] w-full"></div>
                    </div>
                  </div>
                )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const StatusBadge = ({ label, active }: { label: string; active: boolean }) => (
    <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${active ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-300 border-slate-100'}`}>
        {label} {active ? 'CONFIGURED' : 'PENDING'}
    </div>
);

const AssetInput = ({ label, onChange, active, preview }: { label: string; onChange: any; active: boolean; preview?: string | null }) => (
  <div className="mb-6 last:mb-0">
    <label className="text-[9px] font-black text-slate-400 uppercase flex justify-between mb-2 tracking-widest">
        {label} {active && <span className="text-emerald-500">READY</span>}
    </label>
    <div className="flex gap-3 items-center">
      {preview && <img src={preview} className="w-10 h-10 rounded-lg object-cover border border-slate-200" />}
      <input type="file" className="block w-full text-[10px] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white border border-slate-200 rounded-2xl p-2 bg-white cursor-pointer flex-1" onChange={onChange} />
    </div>
  </div>
);

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
