export type SearchResult =
  | {
      type: "employee";
      id: string;
      title: string;
      subtitle?: string;
      href: string;
    }
  | {
      type: "ticket";
      id: string;
      title: string;
      subtitle?: string;
      href: string;
    };

export type SearchResponse = {
  results: SearchResult[];
};