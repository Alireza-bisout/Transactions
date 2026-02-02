import { BadRequestException, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Wallet } from './entity/wallet.entity';
import { DataSource, Repository } from 'typeorm';
import { UserService } from '../user/user.service';
import { DepositDto, WithdrawDto } from './dto/wallet.dto';
import { User } from '../user/entity/user.entity';
import { WalletType } from './enum/wallet.enum';
import { productList } from '../products/products';

@Injectable()
export class WalletService {
    constructor(
        @InjectRepository(Wallet) private walletRepository: Repository<Wallet>,
        private userService: UserService,
        private dataSource: DataSource
    ) { }


    async deposit(depositDto: DepositDto) {
        const queryRunner = this.dataSource.createQueryRunner()
        await queryRunner.connect()
        await queryRunner.startTransaction()
        try {
            const { amount, fullname, mobile } = depositDto
            const user = await this.userService.createUser({ mobile, fullname })
            const userData = await queryRunner.manager.findOneByOrFail(User, { id: user.id })
            const newBalance = userData.balance + amount
            await queryRunner.manager.update(User, { id: user.id }, { balance: newBalance })
            await queryRunner.manager.insert(Wallet, {
                amount,
                type: WalletType.Deposit,
                invoice_number: `INV-${Date.now()}`,
                userId: user.id
            })
            // commit
            await queryRunner.commitTransaction()
            await queryRunner.release()
            return {
                message: "Deposit successful",
                balance: newBalance
            }
        } catch (error) {
            // rollback
            console.log(error)
            await queryRunner.rollbackTransaction()
            await queryRunner.release()
        }
    }

    async paymentByWallet(withdrawDto: WithdrawDto) {
        const { productId, userId } = withdrawDto
        const product = productList.find(p => p.id === productId)
        if (!product) {
            throw new NotFoundException("not found product")
        }
        const queryRunner = this.dataSource.createQueryRunner()
        await queryRunner.connect()
        await queryRunner.startTransaction()

        try {
            const user = await queryRunner.manager.findOneByOrFail(User, { id: userId })
            if (!user) throw new NotFoundException("not found user")
            if (product.price > user.balance) {
                throw new BadRequestException("user balance is not enough")
            }
            const newBalance = user.balance - product.price
            await queryRunner.manager.update(User, { id: user.id }, { balance: newBalance })
            await queryRunner.manager.insert(Wallet, {
                amount: product.price,
                userId: user.id,
                reason: `Payment for product: ${product.name}`,
                productId: product.id,
                type: WalletType.Withdraw,
                invoice_number: `INV-${Date.now()}`,
            })


            // commit
            await queryRunner.commitTransaction()
            await queryRunner.release()

            return {
                message: "Payment order successful",
                balance: newBalance
            }
        } catch (error) {
            // rollback
            console.log(error)
            await queryRunner.rollbackTransaction()
            await queryRunner.release()
            if (error?.statusCode) throw new HttpException(error.message, error?.statusCode)
            throw new BadRequestException(error?.message)
        }

    }

}
