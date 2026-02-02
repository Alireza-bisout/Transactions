import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000, () => {
    console.log("http://localhost:3000")
  });
}
bootstrap();

// ACID - Transactions
// A => Atomicity
//  C => Consistency
//   I => Isolation
//    D => Durability