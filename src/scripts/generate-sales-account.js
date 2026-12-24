const { randomBytes, createHash } = require('node:crypto');
const [, , userId, workspaceId] = process.argv;
if (!userId || !workspaceId) throw new Error('Provide the existing membership user ID and workspace ID.');
const key = randomBytes(32).toString('hex');
const keyHash = createHash('sha256').update(key).digest('hex');
console.log('Give the user this access key privately:', key);
console.log('Add this object to SALES_ACCOUNTS_JSON:', JSON.stringify({ userId, workspaceId, keyHash }));
