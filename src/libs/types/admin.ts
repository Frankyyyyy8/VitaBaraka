export interface AdminListInquiry {
  search?: string;
  status?: string;
}

export interface SupplementAdminInput {
  name: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  discountPrice?: number;
  stock: number;
  status: string;
  halalCertified: boolean;
  servingSize?: string;
  servingsPerContainer?: number;
  ingredients: string[];
  benefits: string[];
  warnings: string[];
  images?: string[];
}
