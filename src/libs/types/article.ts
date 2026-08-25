import { ContentStatus } from "../enums/content.enum";

export interface ArticleInput {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  category: string;
  tags?: string[];
  coverImage?: string;
  featured?: boolean;
  status: ContentStatus;
  publishedAt?: Date | string;
}
