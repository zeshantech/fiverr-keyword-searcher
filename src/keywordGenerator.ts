import { env } from './env';
import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';

export async function generateNicheKeywords(
  baseKeyword: string,
  desiredCount = 50,
): Promise<string[]> {
  const unique = new Set<string>();
  unique.add(baseKeyword);

  try {
    const llm = new ChatOpenAI({
      apiKey: env.OPENAI_API_KEY,
      model: 'gpt-4o-mini',
      temperature: 0.4,
    });

    const prompt = ChatPromptTemplate.fromTemplate(
      `Generate a diverse list of ${desiredCount} highly targeted Fiverr niche keywords based on the base: "{base}". Focus on buyer intent, platforms, industries, tech stacks. Return as a simple newline-separated list, no numbering.`
    );

    const chain = prompt.pipe(llm);
    const res = await chain.invoke({ base: baseKeyword });
    const text = res.content?.toString() ?? '';
    for (const line of text
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)) {
      unique.add(line);
    }
  } catch {
    console.log('Error generating keywords');
  }

  return Array.from(unique);
}
