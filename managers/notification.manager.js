import dotenv from 'dotenv'
import HttpSms from 'httpsms'
import { notiConst } from '../constants/utils.constant.js';
import { getUserDetails, getUserRole, getVendorDetails } from '../controllers/user.controller.js';
import { ROLE } from '../constants/db.constant.js';
dotenv.config()

class Notification {
    httpSMSClient;
    messageHeader;
    system_HttpSMSHeaderContent = `HapiGas \n${('-').repeat(32)} \n\n`
    system_HttpSMSFooterContent = `\n\n${('-').repeat(32)} \nA.Z.I-D.E.V - Team. Thank you`
    role;

    constructor() {
        this.httpSMSClient = new HttpSms()
    }

    sendHttpSMS({ phone, sender, message }) {
        this.httpSMSClient.messages.postSend({
            content: message || 'Hi here is ulrich how are you ',
            from: sender || '+237621236023',
            to: phone || '+237672745831',
        }).then((message) => {
            // save the notification message
            console.log(message);
        })
    }

    async setHeader({ id, user }) {
        let userName = undefined;
        if (!id && !user) return `Hi Sir/Madam, \n`
        if (id) {
            this.role = await getUserRole({ userId: id })
            if (this.role === ROLE.AGENT || this.role === ROLE.HOTEL) {
                const vendorDetails = await getVendorDetails({ vendorId: id, role: this.role })
                userName = vendorDetails.name
                if (!userName) {
                    const userDetails = await getUserDetails({ userId: id })
                    userName = userDetails.username
                }
            } else {
                userName = await getUserDetails({ userId: id })
            }
        } else {
            userName = user
        }
        this.messageHeader = `Hi ${userName}, \n`
        return this.messageHeader
    }

    async getMessage({ reason, sendBy, sendTo }) {
        console.log({ reason, sendBy, sendTo })
        const headerContent = await this.setHeader(sendTo)
        return `${this.system_HttpSMSHeaderContent}${headerContent}${notiConst[reason] || reason || 'There are ongoing activities that concern you.'}${this.system_HttpSMSFooterContent}`
    }

    saveNotification(params) {
        const { receiver, sender, message, status, provider, sim, encrypted, } = params;
    }


}

const notification = new Notification()
export default notification;