
import { GoogleGenAI, Type } from "@google/genai";
import { Part, Invoice } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function predictPartDemand(parts: Part[], recentInvoices: Invoice[]) {
  const partsSummary = parts.map(p => ({
    name: p.name,
    category: p.category,
    currentStock: p.quantity,
    sellingPrice: p.sellingPrice
  }));

  const salesSummary = recentInvoices.slice(0, 50).map(inv => ({
    // Fix: Using correct property name 'invoiceDate' from Invoice type
    date: inv.invoiceDate,
    // Fix: Using correct property name 'description' from InvoiceItem type
    items: inv.items.map(i => ({ name: i.description, qty: i.quantity }))
  }));

  // Fix: Upgrade to gemini-3-pro-preview for complex reasoning task (demand forecasting)
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Analyze the following inventory and sales data. Predict which 3 parts will be in high demand in the next 30 days and suggest a reorder quantity for each based on current stock levels. Return the result in a JSON array of objects with 'partName', 'reason', and 'suggestedReorderQty'.
    
    Inventory: ${JSON.stringify(partsSummary)}
    Recent Sales: ${JSON.stringify(salesSummary)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            partName: { type: Type.STRING },
            reason: { type: Type.STRING },
            suggestedReorderQty: { type: Type.NUMBER }
          },
          required: ["partName", "reason", "suggestedReorderQty"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Failed to parse Gemini response", error);
    return [];
  }
}

export async function voiceSearchQuery(voiceText: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `The user said: "${voiceText}". Extract the main search intent for automobile spare parts. 
    Map it to potential categories: Engine, Brake, Electrical, Body, Accessories. 
    Return a JSON object with 'query' (string) and 'category' (one of the categories or null).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          query: { type: Type.STRING },
          category: { type: Type.STRING }
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || '{}');
  } catch (error) {
    return { query: voiceText, category: null };
  }
}
