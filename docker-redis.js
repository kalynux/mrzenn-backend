import fs from 'fs';
import yargs from 'yargs';
import { execSync } from 'child_process';

console.log('------------------- CLEARING COMPOSED CONTAINER -------------------');
// execSync(`docker stop redis-server`, { stdio: 'inherit' });
// execSync(`docker rm redis-server`, { stdio: 'inherit' });
// execSync(`docker rmi backend-server`, { stdio: 'inherit' });
console.log('------------------- CLEARING COMPOSE VOLUMES -------------------');
execSync(`docker volume prune --force`, { stdio: 'inherit' });
console.log('------------------- STARTING COMPOSE CONTAINER -------------------');
execSync(`docker run --name redis-server -p 2000:6379 -p 2001:8001 -v redis_db:/data redis/redis-stack:latest`, { stdio: 'inherit' });
execSync(`docker exec -it redis-server redis-cli`, { stdio: 'inherit' });
console.log('------------------- FINISHED SUCCESSFULLY -------------------');
