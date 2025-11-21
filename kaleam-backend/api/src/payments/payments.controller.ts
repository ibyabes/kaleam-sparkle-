import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaymentMethod } from './entities/payment.entity';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  private getUser(req: AuthenticatedRequest) {
    return req.user;
  }

  @Post()
  create(@Body() createPaymentDto: CreatePaymentDto, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.paymentsService.create(createPaymentDto, user);
  }

  @Get()
  findAll(
    @Request() req: AuthenticatedRequest,
    @Query('invoiceId') invoiceId?: string,
    @Query('method') method?: PaymentMethod,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const user = this.getUser(req);
    return this.paymentsService.findAll(user, {
      invoiceId,
      method,
      dateFrom,
      dateTo,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.paymentsService.findOne(id, user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePaymentDto: UpdatePaymentDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);
    return this.paymentsService.update(id, updatePaymentDto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.paymentsService.remove(id, user);
  }
}

