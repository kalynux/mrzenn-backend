import axios from 'axios';
import dotenv from 'dotenv';
import FileManager from './file.manager.js';
dotenv.config();

class CurrencyManager {
    constructor() {
        this.fileOptions = {
            filename: 'latestExRates',
            extension: '.json',
        };
        this.fileManager = new FileManager();
    }

    async getRate(currency) {
        const rates = await this.fileManager.readFrom(this.fileOptions);
        if (!rates) return false;
        return Math.floor(rates[currency]);
    }

    async convertInUSD(amount, currency) {
        const rate = await this.getRate(currency);
        if (!rate) return false;
        return Number(amount) / rate;
    }

    async getCredits(amount, currency) {
        const base = process.env.BASE_CREDIT_RATE;
        const amountInUSD = await this.convertInUSD(amount, currency);
        if (!amountInUSD) return false;
        return Math.floor(Number(amountInUSD) * base);
    }

    async getLatesRate() {
        var config = {
            method: 'get',
            maxBodyLength: Infinity,
            url: `https://openexchangerates.org/api/latest.json`,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            params: { app_id: process.env.EXCHANGE_RATE_APP_ID },
        };

        axios(config)
            .then((response) => {
                if (response.status === 200 || response.rates) {
                    this.fileManager.writeInto({ ...this.fileOptions, data: response.data.rates });
                }
            })
            .catch((error) => {
                console.log(error);
            });
    }
}

const exRate = new CurrencyManager();

export default exRate;
