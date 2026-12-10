
// import 'dotenv/config';

// import {
//   PrismaClient,
//   AuthProviderType,
//   UserStatus,
// } from '@prisma/client';


// import {VehicleMasterStatus } from '@prisma/client';

// const vehicleModels = [
//   // Toyota
//   {
//     name: 'Camry',
//     description: 'Toyota midsize sedan',
//     vehicleMakeId: 'eb61ba44-6bdb-4a69-a53a-d9717a2999a3',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },
//   {
//     name: 'Corolla',
//     description: 'Toyota compact sedan',
//     vehicleMakeId: 'eb61ba44-6bdb-4a69-a53a-d9717a2999a3',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },
//   {
//     name: 'RAV4',
//     description: 'Toyota compact SUV',
//     vehicleMakeId: 'eb61ba44-6bdb-4a69-a53a-d9717a2999a3',
//     vehicleTypeId: '5b67ad53-96b6-49cb-a213-a54082d5226d',
//   },

//   // Honda
//   {
//     name: 'Civic',
//     description: 'Honda compact sedan',
//     vehicleMakeId: '21bbdbc2-594e-425d-8e79-513a866e8f15',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },
//   {
//     name: 'Accord',
//     description: 'Honda midsize sedan',
//     vehicleMakeId: '21bbdbc2-594e-425d-8e79-513a866e8f15',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },
//   {
//     name: 'CR-V',
//     description: 'Honda compact SUV',
//     vehicleMakeId: '21bbdbc2-594e-425d-8e79-513a866e8f15',
//     vehicleTypeId: '5b67ad53-96b6-49cb-a213-a54082d5226d',
//   },

//   // Hyundai
//   {
//     name: 'Elantra',
//     description: 'Hyundai compact sedan',
//     vehicleMakeId: '8bc3c9c3-6ec7-4e20-af2b-fb5d93e126f9',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },
//   {
//     name: 'Tucson',
//     description: 'Hyundai compact SUV',
//     vehicleMakeId: '8bc3c9c3-6ec7-4e20-af2b-fb5d93e126f9',
//     vehicleTypeId: '5b67ad53-96b6-49cb-a213-a54082d5226d',
//   },

//   // Ford
//   {
//     name: 'Escape',
//     description: 'Ford compact SUV',
//     vehicleMakeId: '599d857a-aabd-4de8-8f7a-62bff0265590',
//     vehicleTypeId: '5b67ad53-96b6-49cb-a213-a54082d5226d',
//   },
//   {
//     name: 'Fusion',
//     description: 'Ford midsize sedan',
//     vehicleMakeId: '599d857a-aabd-4de8-8f7a-62bff0265590',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },

//   // Nissan
//   {
//     name: 'Altima',
//     description: 'Nissan midsize sedan',
//     vehicleMakeId: '3981682f-d230-46b0-8a8d-601e6929a9c6',
//     vehicleTypeId: '3ecbce33-1b2f-47fd-970b-6ff520fa5c10',
//   },
//   {
//     name: 'Rogue',
//     description: 'Nissan compact SUV',
//     vehicleMakeId: '3981682f-d230-46b0-8a8d-601e6929a9c6',
//     vehicleTypeId: '5b67ad53-96b6-49cb-a213-a54082d5226d',
//   },
// ];

// export async function seedVehicleModels(prisma: PrismaClient) {
//   for (const model of vehicleModels) {
//     const code = model.name
//       .normalize('NFKD')
//       .replace(/[\u0300-\u036f]/g, '')
//       .toUpperCase()
//       .replace(/[^A-Z0-9]+/g, '_')
//       .replace(/^_+|_+$/g, '');

//     await prisma.vehicleModel.upsert({
//       where: {
//         vehicleMakeId_code: {
//           vehicleMakeId: model.vehicleMakeId,
//           code,
//         },
//       },
//       update: {
//         name: model.name,
//         description: model.description,
//         vehicleTypeId: model.vehicleTypeId,
//         status: VehicleMasterStatus.ACTIVE,
//       },
//       create: {
//         ...model,
//         code,
//         status: VehicleMasterStatus.ACTIVE,
//       },
//     });
//   }

//   console.log(`Successfully seeded ${vehicleModels.length} vehicle models.`);
// }

// const prisma = new PrismaClient();

// async function main() {
 

//   // 2. Seed vehicle models
//   await seedVehicleModels(prisma);
// }

// main()
//   .catch((error) => {
//     console.error('Seed failed:', error);
//     process.exitCode = 1;
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });
