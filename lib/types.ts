export interface Article {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  link: string;
  pubDate: string;
  content: string;
  contentSnippet: string;
  region: string;
  country: string;
  category: string;
  image?: string | null;
}

export interface FilterState {
  regions: string[];
  countries: string[];
  categories: string[];
  sources: string[];
  search: string;
}
