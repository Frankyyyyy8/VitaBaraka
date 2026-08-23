import CategoryModel from "../schema/Category.model";
import type { CategoryInput } from "../libs/types/category";

/** Category business layer keeps database operations out of HTTP controllers. */
export default class CategoryService {
  public async getActive() {
    return CategoryModel.find({ active: true }).sort({ name: 1 });
  }

  public async create(input: CategoryInput) {
    return CategoryModel.create(input);
  }
}
