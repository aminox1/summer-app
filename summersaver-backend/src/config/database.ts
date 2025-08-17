import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/summersaver';
    
    const conn = await mongoose.connect(mongoURI, {
      // Options de connection recommandées
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      family: 4 // Use IPv4, skip trying IPv6
    });

    console.log(`✅ MongoDB connecté: ${conn.connection.host}`);
    console.log(`📊 Base de données: ${conn.connection.name}`);

    // Gestion des événements de connection
    mongoose.connection.on('error', (err) => {
      console.error('❌ Erreur MongoDB:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB déconnecté');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB reconnecté');
    });

  } catch (error) {
    console.error('❌ Erreur de connection MongoDB:', error);
    // Exit process with failure
    process.exit(1);
  }
};

// Fonction pour fermer la connection proprement
export const closeDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('🔒 Connection MongoDB fermée');
  } catch (error) {
    console.error('❌ Erreur lors de la fermeture MongoDB:', error);
  }
};