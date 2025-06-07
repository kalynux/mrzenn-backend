import express from 'express';
import {
    authEnd,
    loginEnd,
    logoutUserEnd,
    registerEnd,
} from '../controllers/auth.controller.js';
import { checkUserInfo, checkUserLoginInfo } from '../middlewares/checker.midware.js';
import { authStrictToken } from '../middlewares/auth.midware.js';
// import passport from 'passport';

const router = express.Router();

router.post('/register', checkUserInfo, registerEnd);
router.post('/login', checkUserLoginInfo, loginEnd);
router.post('/auth-user', authStrictToken, authEnd);
router.post('/logout', logoutUserEnd);
// router.post('/auth-user', authStrictToken, (req, res) => res.send("VAlID"));

// google authentication routes
// router.get(
//     '/social/google',
//     passport.initialize(),
//     googlePassportConfig,
//     passport.authenticate('google', { scope: ['profile', 'email'] })
// );

// router.get(
//     '/google/callback',
//     passport.authenticate('google', {
//         failureRedirect: `${process.env.CLIENT_URL}/login?success=0`,
//         session: false,
//     }),
//     (req, res) => {
//         console.log(req.user);
//         const url = new URL(
//             `${process.env.CLIENT_URL}/login?success=1&id=${
//                 req.user.message.userId || req.user.message._id || undefined
//             }`
//         );
//         res.redirect(url);
//     }
// );

// // facebook authentication routes
// router.get(
//     '/social/facebook',
//     passport.initialize(),
//     facebookPassportConfig,
//     passport.authenticate('facebook', { scope: ['public_profile', 'email'] })
// );

// router.get(
//     '/facebook/callback',
//     passport.authenticate('facebook', {
//         failureRedirect: `${process.env.CLIENT_URL}/login?success=0`,
//         session: false,
//     }),
//     (req, res) => {
//         console.log(req.user);
//         const url = new URL(
//             `${process.env.CLIENT_URL}/login?success=1&id=${
//                 req.user.message.userId || req.user.message._id || undefined
//             }`
//         );
//         res.redirect(url);
//     }
// );

export { router as authRoute };
