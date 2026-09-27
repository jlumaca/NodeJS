import UserDAO from "../dao/UserDAO.js";

class UserRepository {

    constructor() {
        this.dao = new UserDAO();
    }

    async getUsers() {
        return await this.dao.getAll();
    }

    async getUserById(id) {
        return await this.dao.getById(id);
    }

    async getUserByEmail(email) {
        return await this.dao.getByEmail(email);
    }

    async createUser(userData) {
        return await this.dao.create(userData);
    }

    async updateUser(id, userData) {
        return await this.dao.update(id, userData);
    }

    async deleteUser(id) {
        return await this.dao.delete(id);
    }
}

export default UserRepository;