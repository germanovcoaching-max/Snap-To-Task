import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { TaskData, SubtaskData, CalendarEventData } from "../types";

export const callGeminiAPI = async <T,>(
  prompt: string,
  imageBase64: string | null,
  responseSchema?: any
): Promise<T> => {
  // Fix: Per coding guidelines, API key must come from process.env.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-2.5-flash';

  const parts: any[] = [{ text: prompt }];
  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: "image/png",
        data: imageBase64,
      },
    });
  }

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
        model,
        contents: { parts },
        config: {
            responseMimeType: responseSchema ? "application/json" : "text/plain",
            responseSchema: responseSchema,
        }
    });
    
    const text = response.text;
    if (responseSchema) {
        // The API returns a JSON string that needs to be parsed
        return JSON.parse(text) as T;
    }
    return text as T;

  } catch (error) {
    console.error("Gemini API Error:", error);
    let message = 'An unknown error occurred with the Gemini API.';
    if(error instanceof Error) {
        message = error.message;
    } else if (typeof error === 'object' && error !== null && 'message' in error) {
        message = String((error as {message: unknown}).message);
    }
    throw new Error(`Gemini API call failed: ${message}`);
  }
};

export const generateTaskFromContent = (
    text: string, 
    imageBase64: string | null,
    customPrompt: string | undefined
): Promise<TaskData> => {
    const currentTimeISO = new Date().toISOString();
    const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    let summarizationPrompt = `
        Current date and time is ${currentTimeISO} in the ${userTimezone} timezone.
        Analyze the following text and extract the key task information.
        Text: "${text}"
        
        Your entire response must be ONLY a JSON object with the specified schema.
        - "title": A concise title for the task.
        - "description": A detailed description.
        - "dueDate": The due date in ISO 8601 format (YYYY-MM-DDTHH:mm:ss). If the text mentions relative times like "tomorrow at 3pm", calculate the exact date and time based on the current time provided. If no date is found, return an empty string.
        - "attendees": An array of any email addresses found in the text.
        - "location": A Google Maps link if found.
        - "videoLink": A Zoom or Google Meet link if found.
        Do not add any extra text, disclaimers, or explanations.
    `;

    if (customPrompt) {
        summarizationPrompt += `\n\n--- IMPORTANT CUSTOM INSTRUCTIONS ---\n${customPrompt}`;
    }

    const schema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            dueDate: { type: Type.STRING },
            attendees: { type: Type.ARRAY, items: { type: Type.STRING } },
            location: { type: Type.STRING },
            videoLink: { type: Type.STRING },
        },
        required: ["title", "description", "dueDate", "attendees", "location", "videoLink"]
    };
    
    // Fix: Per coding guidelines, API key parameter removed.
    return callGeminiAPI<TaskData>(summarizationPrompt, imageBase64, schema);
};


export const generateSubtasksFromTask = (
    title: string, 
    description: string,
    customPrompt: string | undefined
): Promise<SubtaskData> => {
    let subtaskPrompt = `Based on the following task, generate a relevant checklist. Task Title: "${title}". Description: "${description}". Your response must be ONLY a JSON object with keys: "checklistName" (a short, relevant name for the checklist) and "items" (an array of 3-5 string subtasks). Example: {"checklistName": "Project Setup", "items": ["Define scope", "Create timeline"]}. Do not add any other text.`;

    if (customPrompt) {
        subtaskPrompt += `\n\n--- IMPORTANT CUSTOM INSTRUCTIONS ---\n${customPrompt}`;
    }

    const schema = {
        type: Type.OBJECT,
        properties: {
            checklistName: { type: Type.STRING },
            items: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["checklistName", "items"]
    };

    // Fix: Per coding guidelines, API key parameter removed.
    return callGeminiAPI<SubtaskData>(subtaskPrompt, null, schema);
};


export const generateLabelsForTask = (
    title: string, 
    description: string,
    customPrompt: string | undefined
): Promise<string[]> => {
    let labelPrompt = `Based on the task title "${title}" and description "${description}", suggest 3-5 relevant, single-word labels. Your response must be ONLY a JSON array of strings, like ["Work", "Urgent", "Marketing"]. Do not add any other text.`;
    
    if (customPrompt) {
        labelPrompt += `\n\n--- IMPORTANT CUSTOM INSTRUCTIONS ---\n${customPrompt}`;
    }

    const schema = {
        type: Type.ARRAY,
        items: { type: Type.STRING }
    };

    // Fix: Per coding guidelines, API key parameter removed.
    return callGeminiAPI<string[]>(labelPrompt, null, schema);
};

export const ocrImage = (
    imageBase64: string
): Promise<string> => {
    const ocrPrompt = "Extract all text from the attached image. Return only the raw text as a string, without any formatting or explanations.";
    // Fix: Per coding guidelines, API key parameter removed.
    return callGeminiAPI<string>(ocrPrompt, imageBase64);
};

export const generateCalendarEventFromText = (
    text: string
): Promise<CalendarEventData> => {
    const currentTimeISO = new Date().toISOString();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const prompt = `
        Analyze the following text and extract information for a calendar event.
        The current date and time is ${currentTimeISO} in the user's timezone, which is ${timezone}.
        Text: "${text}"

        Your entire response must be ONLY a JSON object with the specified schema.
        - "title": A concise title for the event.
        - "description": A short description. If none, leave it empty.
        - "startTime": The event start time in ISO 8601 format (YYYY-MM-DDTHH:mm:ss). Calculate this based on the current time if relative times like "tomorrow at 3pm" are used. If no time is found, return an empty string.
        - "endTime": The event end time in ISO 8601 format. Assume a 1-hour duration if not specified.

        Do not add any extra text, disclaimers, or explanations.
    `;
    const schema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            startTime: { type: Type.STRING },
            endTime: { type: Type.STRING },
        },
        required: ["title", "description", "startTime", "endTime"]
    };

    return callGeminiAPI<CalendarEventData>(prompt, null, schema);
};