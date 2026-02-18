
import { SubtitleEntry } from '../types';

export const parseSRT = (content: string): SubtitleEntry[] => {
  const entries: SubtitleEntry[] = [];
  const srtRegex = /(\d+)\r?\n(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})\r?\n([\s\S]*?)(?=\r?\n\r?\n|\r?\n*$)/g;
  
  let match;
  while ((match = srtRegex.exec(content)) !== null) {
    entries.push({
      id: parseInt(match[1]),
      startTime: match[2],
      endTime: match[3],
      text: match[4].trim(),
    });
  }
  return entries;
};

export const stringifySRT = (entries: SubtitleEntry[]): string => {
  return entries.map(entry => {
    const text = entry.translatedText || entry.text;
    return `${entry.id}\n${entry.startTime} --> ${entry.endTime}\n${text}\n`;
  }).join('\n');
};
