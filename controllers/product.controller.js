import { ProductService } from "../services/product.service.js";

export async function addProductEnd(req, res, next) {
    const product = new ProductService(req, res);
    return product.addProduct({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateProductEnd(req, res, next) {
    const product = new ProductService(req, res);
    return product.updateProduct({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getProductByIdEnd(req, res, next) {
    const product = new ProductService(req, res);
    return product.getProductById({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getMyProductEnd(req, res, next) {
    const product = new ProductService(req, res);
    return product.getMyProduct({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function deleteProductByIdEnd(req, res, next) {
    const product = new ProductService(req, res);
    return product.deleteProductById({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function bulkPreUploadProductsEnd(req, res, next) {
    const product = new ProductService(req, res, next);
    console.log('START BULK PRE PLOAD...')
    return product.bulkPreUploadProductsWithValidation().then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getProductsFromRAGSearchEnd(req, res, next) {
    const product = new ProductService(req, res, next);
    return product.getProductsFromRAGSearch().then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

