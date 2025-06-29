import cron from "node-cron";
import dotenv from "dotenv";
dotenv.config()

export class CronManager {
    constructor() {
        this.processors = {};
    }

    everyDay(load = () => { console.log('No function set for Every Day') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 * * *', () => {
            load();
        });
    }

    everyHour(load = () => { console.log('No function set for Every Hours') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 * * * *', () => {
            load();
        });
    }

    everyMinute(load = () => { console.log('No function set for Every Minutes') }) {
        if (typeof load !== "function") return null
        cron.schedule('* * * * *', () => {
            load();
        });
    }

    everySecond(load = () => { console.log('No function set for Every Seconds') }) {
        if (typeof load !== "function") return null
        cron.schedule('* * * * * *', () => {
            load();
        });
    }

    everyWorkingDay(load = () => { console.log('No function set for Every Minutes') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 * * 1-5', () => {
            load();
        });
        // Monday to Friday
    }

    everySunday(load = () => { console.log('No function set for Every Sunday') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 * * 7', () => {
            load();
        });
    }

    everyMonth(load = () => { console.log('No function set for Every month') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 1 * *', () => {
            load();
        });
    }

    everyNewYear(load = () => { console.log('No function set for Every New Year') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 1 1 *', () => {
            load();
        });
    }

    // async doJob({ queueName = "newJobs", job = () => { console.log('No function set for Every New Year') }, wait = 60 }) {
    //     if (typeof job !== "function" || typeof wait !== "number") return null
    //     const queues = new Queue(queueName, 'redis://127.0.0.1:6379')
    //     const newJob = await queues.add(
    //         { job },
    //         { delay: wait * 1000 }
    //     );
    //     return newJob;
    // }

    // In your Job class
    // async setJob({ queueName = "newJobQueue", data = {}, wait = 60 }) {
    //     try {
    //         if (typeof wait !== "number") throw new Error("Wait time must be a number");
    //         if (typeof data !== "object") throw new Error("Data must be an object");

    //         const queues = new Queue(queueName, 'redis://127.0.0.1:6379')

    //         // add the job to the queue
    //         const newJob = await queues.add(
    //             { ...data },
    //             { delay: wait * 1000 }
    //         );

    //         return newJob;
    //     } catch (error) {
    //         throw error;
    //     }
    // }

    // findJobById({ queueName = "newJobs", jobId }) {
    //     if (typeof jobId !== "string" || !jobId) return null
    //     const queues = new Queue(queueName, 'redis://127.0.0.1:6379')
    //     return queues.getJob(jobId)
    // }



}