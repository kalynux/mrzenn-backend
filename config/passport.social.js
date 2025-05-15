import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import passport from 'passport';

const passportConfig = (req, res, next) => {
    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: '/api/v1/google/callback',
            },
            function (accessToken, refreshToken, profile, cb) {
                console.log('in config')
                // console.log(accessToken, refreshToken, profile)
                return cb(null, "well done!");
            }
        )
    );


    passport.serializeUser((user, done) => {
        done(null, user);
    });

    passport.deserializeUser((user, done) => {
        done(null, user);
    });

    next()
}

export default passportConfig;
