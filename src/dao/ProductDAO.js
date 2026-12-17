import Product from "../models/Product.js";

class ProductDAO {

    async getAll(filter, options) {
        return await Product.paginate(filter, options);
    }

    async getById(id) {
        return await Product.findById(id);
    }

    async create(productData) {
        return await Product.create(productData);
    }

    async update(id, productData) {
        return await Product.findByIdAndUpdate(
            id,
            productData,
            {
                returnDocument: "after",
                runValidators: true
            }
        );
    }

    async delete(id) {
        return await Product.findByIdAndDelete(id);
    }
}

export default ProductDAO;