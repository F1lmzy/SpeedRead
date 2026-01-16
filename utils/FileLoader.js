import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import * as Clipboard from 'expo-clipboard';
import * as pdfjsLib from 'pdfjs-dist';

// Define a worker for PDF.js (in this case, we might need a workaround for React Native)
// Standard pdf.js worker doesn't work out of the box in RN easily without a WebView or specific setup.
// However, for pure text extraction, we can try to use the library in a simplified way or rely on a different strategy.
// Given the environment constraints, we will attempt to use pdfjs-dist directly but if it fails (due to lack of DOM/Canvas),
// we will have to inform the user.
//
// NOTE: pdfjs-dist often requires 'global.window' or 'global.document' polyfills in RN.
// We will add basic mocks to try and make it work for text only.

if (typeof window === 'undefined') {
  global.window = global;
  global.document = {
    createElement: () => ({}), // Mock
  };
}

// Utility class for handling file imports
export const FileLoader = {
  
  // Get text from clipboard
  async getFromClipboard() {
    const text = await Clipboard.getStringAsync();
    return text || '';
  },

  // Pick a file using system picker
  async pickFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/epub+zip', 'text/plain'],
        copyToCacheDirectory: true
      });
      
      if (result.canceled) return null;
      return result.assets[0];
    } catch (err) {
      console.error("Pick error:", err);
      return null;
    }
  },

  // Parse file content based on type
  async parseFile(fileAsset) {
    if (!fileAsset) return '';

    const { uri, mimeType, name } = fileAsset;

    try {
      if (mimeType === 'text/plain' || name.endsWith('.txt')) {
        return await FileSystem.readAsStringAsync(uri);
      } 
      
      if (mimeType === 'application/epub+zip' || name.endsWith('.epub')) {
        return await this.parseEpub(uri);
      }

      if (mimeType === 'application/pdf' || name.endsWith('.pdf')) {
        return await this.parsePdf(uri);
      }

      return "Unsupported file format.";
    } catch (err) {
      console.error("Parse error:", err);
      return `Error parsing file: ${err.message}`;
    }
  },

  // EPUB Parser Logic
  async parseEpub(uri) {
    try {
      // 1. Read file as Base64
      const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      
      // 2. Load into JSZip
      const zip = await JSZip.loadAsync(b64, { base64: true });
      
      // 3. Robust parsing: Find container.xml to locate content.opf
      let contentOpfPath = '';
      try {
        const containerXml = await zip.file("META-INF/container.xml")?.async("string");
        if (containerXml) {
            const match = containerXml.match(/full-path="([^"]+)"/);
            if (match && match[1]) {
                contentOpfPath = match[1];
            }
        }
      } catch (e) {
          console.warn("Could not find container.xml, falling back to heuristics");
      }

      // If we found content.opf, let's try to find the spine to get correct reading order
      let spineFiles = [];
      if (contentOpfPath) {
          const contentOpf = await zip.file(contentOpfPath)?.async("string");
          if (contentOpf) {
              // Extract manifest items to map ID to href
              const manifest = {};
              const manifestRegex = /<item[^>]*id="([^"]+)"[^>]*href="([^"]+)"/g;
              let match;
              while ((match = manifestRegex.exec(contentOpf)) !== null) {
                  manifest[match[1]] = match[2];
              }

              // Extract spine items in order
              const spineRegex = /<itemref[^>]*idref="([^"]+)"/g;
              while ((match = spineRegex.exec(contentOpf)) !== null) {
                  const idref = match[1];
                  if (manifest[idref]) {
                      // Resolve path relative to content.opf location
                      const opfDir = contentOpfPath.split('/').slice(0, -1).join('/');
                      const fullPath = opfDir ? `${opfDir}/${manifest[idref]}` : manifest[idref];
                      spineFiles.push(fullPath);
                  }
              }
          }
      }

      // If spine logic failed, fall back to grabbing all HTML/XHTML
      let filesToRead = [];
      if (spineFiles.length > 0) {
          filesToRead = spineFiles.map(path => zip.file(path)).filter(f => !!f);
      } else {
          // Heuristic fallback
          zip.forEach((relativePath, zipEntry) => {
            if (relativePath.match(/\.(xhtml|html|xml)$/i) && !relativePath.includes('container.xml') && !relativePath.includes('.opf')) {
              filesToRead.push(zipEntry);
            }
          });
          // Simple sort as last resort
          filesToRead.sort((a, b) => a.name.localeCompare(b.name));
      }

      let fullText = "";
      for (const file of filesToRead) {
        const content = await file.async("string");
        const text = this.stripHtml(content);
        if (text.trim().length > 0) {
             fullText += text + "\n\n";
        }
      }

      return fullText.trim() || "Could not extract text from EPUB.";

    } catch (err) {
      console.error("EPUB Error:", err);
      return "Failed to parse EPUB file. It might be DRM protected or corrupted.";
    }
  },

  // PDF Parser Logic
  async parsePdf(uri) {
      // NOTE: PDF.js in React Native without WebView is extremely tricky.
      // This is a best-effort implementation.
      // Ideally, we would use a native module like 'react-native-pdf' or 'expo-file-system' upload to a server.
      // But for this JS-only environment:
      
      try {
        const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        const binaryData = atob(b64); // Need a polyfill for atob if not present, but RN usually has it or uses Buffer
        
        // Mocking the loading task
        const loadingTask = pdfjsLib.getDocument({ data: binaryData });
        const pdf = await loadingTask.promise;
        
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + "\n\n";
        }
        
        return fullText.trim() || "PDF parsed but contained no text (might be scanned images).";

      } catch (err) {
          console.error("PDF Error:", err);
          return "Failed to parse PDF. (PDF parsing in this environment is experimental). try copying text from the PDF.";
      }
  },

  // Helper: Remove HTML tags and decode entities
  stripHtml(html) {
    if (!html) return "";
    
    // Remove head, script, style
    let text = html.replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "");
    text = text.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, "");
    text = text.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, "");
    
    // Replace block tags with newlines
    text = text.replace(/<\/(p|div|h\d|li|br)>/gi, "\n");
    text = text.replace(/<br\s*\/?>/gi, "\n");
    
    // Remove all other tags
    text = text.replace(/<[^>]+>/g, "");
    
    // Decode entities
    text = text.replace(/&nbsp;/g, " ");
    text = text.replace(/&amp;/g, "&");
    text = text.replace(/&lt;/g, "<");
    text = text.replace(/&gt;/g, ">");
    text = text.replace(/&quot;/g, '"');
    text = text.replace(/&#39;/g, "'");
    text = text.replace(/&[a-z]+;/g, " "); // Generic entity removal
    
    // Clean up excessive whitespace
    return text.replace(/\s+/g, " ").trim();
  }
};
