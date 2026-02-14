import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";

export interface AIProvider {
  name: string;
  analyze(systemPrompt: string, contractText: string): Promise<string>;
  generate(systemPrompt: string, userContent: string): Promise<string>;
}

export function getOpenAIProvider(): AIProvider {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  return {
    name: "openai",
    async analyze(systemPrompt: string, contractText: string): Promise<string> {
      const response = await client.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Please analyze the following contract and provide your assessment in the JSON format specified in your instructions.\n\n---CONTRACT START---\n${contractText}\n---CONTRACT END---` },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      });

      return response.choices[0]?.message?.content || "{}";
    },
    async generate(systemPrompt: string, userContent: string): Promise<string> {
      const response = await client.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      });

      return response.choices[0]?.message?.content || "{}";
    },
  };
}

export function getGeminiProvider(): AIProvider {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  const analyzeModel = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
    },
  });

  const generateModel = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    generationConfig: {
      temperature: 0.3,
      responseMimeType: "application/json",
      maxOutputTokens: 8192,
    },
  });

  return {
    name: "gemini",
    async analyze(systemPrompt: string, contractText: string): Promise<string> {
      const result = await analyzeModel.generateContent([
        systemPrompt,
        `Please analyze the following contract and provide your assessment in the JSON format specified in your instructions.\n\n---CONTRACT START---\n${contractText}\n---CONTRACT END---`,
      ]);

      return result.response.text();
    },
    async generate(systemPrompt: string, userContent: string): Promise<string> {
      const result = await generateModel.generateContent([
        systemPrompt,
        userContent,
      ]);

      return result.response.text();
    },
  };
}

export function getProvider(name: string = "gemini"): AIProvider {
  switch (name) {
    case "openai":
      return getOpenAIProvider();
    case "gemini":
      return getGeminiProvider();
    default:
      return getGeminiProvider();
  }
}
