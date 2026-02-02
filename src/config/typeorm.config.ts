import { TypeOrmModuleOptions } from "@nestjs/typeorm";

export const TypeOrmConfig = (): TypeOrmModuleOptions => {
    const { DB_HOST, DB_NAME, DB_PASSWORD, DB_PORT, DB_USERNAME } = process.env
    return {
        type: "postgres",
        host: "localhost",
        port: 5432,
        username: "postgres",
        password: "09914426404",
        database: "wallet",
        synchronize: true,
        autoLoadEntities: false,
        entities: [
            "dist/**/**/**/*.entity{.ts,.js}",
            "dist/**/**/*.entity{.ts,.js}"
        ]

    }
}