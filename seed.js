require('dotenv').config();
import { connect } from 'mongoose';

connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

import { deleteMany, insertMany } from './models/Product';

const seedProducts = async () => {
    const products = [
        { id: '1', name: '1L Top Grenadine', category: 'Soft Drinks', price: 500, stock: 50, barcode: '8801645450012', sku: 'TG1LGRD', unit: 'bottle', cost: 350, taxRate: 7.5 },
        { id: '2', name: 'Coca-Cola 1L', category: 'Soft Drinks', price: 600, stock: 30, barcode: '8801645450013', sku: 'CC1L', unit: 'bottle', cost: 450, taxRate: 7.5 },
        { id: '3', name: 'Fanta Orange 30cl', category: 'Soft Drinks', price: 300, stock: 100, barcode: '8801645450014', sku: 'FO30CL', unit: 'bottle', cost: 200, taxRate: 7.5 },
        { id: '4', name: 'Sprite 1L', category: 'Soft Drinks', price: 500, stock: 40, barcode: '8801645450015', sku: 'SP1L', unit: 'bottle', cost: 350, taxRate: 7.5 },
        { id: '5', name: '1L Djino', category: 'Soft Drinks', price: 700, stock: 25, barcode: '8801645450016', sku: 'DJ1L', unit: 'bottle', cost: 500, taxRate: 7.5 },
        { id: '6', name: '1L Orangina', category: 'Soft Drinks', price: 800, stock: 15, barcode: '8801645450017', sku: 'OR1L', unit: 'bottle', cost: 600, taxRate: 7.5 },
        { id: '7', name: 'Desperados 33cl', category: 'Alcoholic Drinks', price: 1000, stock: 60, barcode: '8801645450030', sku: 'DESP33CL', unit: 'bottle', cost: 700, taxRate: 10 },
        { id: '8', name: 'Heineken 33cl', category: 'Alcoholic Drinks', price: 800, stock: 80, barcode: '8801645450031', sku: 'HEIN33CL', unit: 'bottle', cost: 550, taxRate: 10 },
        { id: '9', name: 'Guinness 33cl', category: 'Alcoholic Drinks', price: 900, stock: 45, barcode: '8801645450032', sku: 'GUIN33CL', unit: 'bottle', cost: 650, taxRate: 10 },
        { id: '10', name: '33CL Amstel', category: 'Alcoholic Drinks', price: 750, stock: 70, barcode: '8801645450033', sku: 'AMST33CL', unit: 'bottle', cost: 500, taxRate: 10 }
    ];

    try {
        await deleteMany({});
        await insertMany(products);
        console.log('Products seeded successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding products:', error);
        process.exit(1);
    }
};

seedProducts();