import fs from "fs/promises";

export default class ProductManager {
    constructor(path) {
        this.path = path;
    }

    async getProducts() {
        try {
            const data = await fs.readFile(this.path, "utf-8");
            return JSON.parse(data);
        } catch {
            return [];
        }
    }

    async getProductById(id) {
        const products = await this.getProducts();
        return products.find(p => p.id === Number(id));
    }

    async addProduct(product) {
        const products = await this.getProducts();

        const newId =
            products.length > 0
                ? Math.max(...products.map(p => p.id)) + 1
                : 1;

        const newProduct = {
            id: newId,
            ...product
        };

        products.push(newProduct);

        await fs.writeFile(
            this.path,
            JSON.stringify(products, null, 2)
        );

        return newProduct;
    }

    async updateProduct(id, data) {
        const products = await this.getProducts();

        const index = products.findIndex(
            p => p.id === Number(id)
        );

        if (index === -1) return null;

        products[index] = {
            ...products[index],
            ...data,
            id: products[index].id
        };

        await fs.writeFile(
            this.path,
            JSON.stringify(products, null, 2)
        );

        return products[index];
    }

    async deleteProduct(id) {
        const products = await this.getProducts();

        const filtered = products.filter(
            p => p.id !== Number(id)
        );

        await fs.writeFile(
            this.path,
            JSON.stringify(filtered, null, 2)
        );
    }
}