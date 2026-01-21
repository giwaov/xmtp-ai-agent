import crypto from 'crypto';

// Generate random wallet private key
const walletKey = '0x' + crypto.randomBytes(32).toString('hex');

// Generate random database encryption key
const dbEncryptionKey = '0x' + crypto.randomBytes(32).toString('hex');

console.log('\n🔐 Generated XMTP Keys\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('Add these to your .env file:\n');
console.log(`XMTP_WALLET_KEY=${walletKey}`);
console.log(`XMTP_DB_ENCRYPTION_KEY=${dbEncryptionKey}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log('⚠️  Keep these keys safe! They control your agent\'s identity.\n');
