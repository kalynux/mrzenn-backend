import dotenv from 'dotenv';
import { google } from 'googleapis';
dotenv.config();

export default class GoogleService {
    constructor(clientId, clientSecret, redirectUri) {
        this.clientId = process.env.GOOGLE_CLIENT_ID;
        this.clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        this.redirectUri = process.env.GOOGLE_REDIRECT_URL;
        this.apiKey = process.env.GOOGLE_API_KEY;
        this.youtubeVersion = 'v3';
    }

    get oauth2client() {
        return new google.auth.OAuth2(this.clientId, this.clientSecret, this.redirectUri);
    }

    get youtube() {
        const ytb = google.youtube({
            version: this.youtubeVersion,
            auth: this.apiKey,
        });

        return ytb;
    }
}
