export interface Word {
  id: number;
  /** The English word */
  word: string;
  /** Phonetic transcription */
  phonetic: string;
  /** Part of speech (noun, verb, adjective, etc.) */
  partOfSpeech: string;
  /** Definition of the word */
  definition: string;
  /** Example sentences */
  example: string;
  /** Path to local audio file */
  audio?: string;
  /** CEFR level */
  cefr?: string;
}

export interface UserState {
  username: string | null;
  isFirstVisit: boolean;
}

export interface ProgressState {
  /** Set of word indices that the user has marked as learned */
  learnedWords: number[];
  pronunciationScores: Record<number, number>;
}
