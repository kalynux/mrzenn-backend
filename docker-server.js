import fs from 'fs';
import yargs from 'yargs';
import { execSync } from 'child_process';

console.log('------------------- CLEARING COMPOSED CONTAINER -------------------');
// execSync(`docker-compose stop`, { stdio: 'inherit' });
// execSync(`docker-compose down`, { stdio: 'inherit' });
// // execSync(`docker rmi backend-server`, { stdio: 'inherit' });
// console.log('------------------- CLEARING COMPOSE VOLUMES -------------------');
// execSync(`docker volume prune --force`, { stdio: 'inherit' });
console.log('------------------- STARTING COMPOSE CONTAINER -------------------');
execSync(`docker-compose up -d`, { stdio: 'inherit' });
console.log('------------------- FINISHED SUCCESSFULLY -------------------');
