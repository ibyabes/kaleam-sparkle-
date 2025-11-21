import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { InvoiceStatus } from './entities/invoice.entity';
import { PaymentsService } from '../payments/payments.service';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoicesController {
  constructor(
    private readonly invoicesService: InvoicesService,
    private readonly paymentsService: PaymentsService,
  ) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post()
  create(@Body() createInvoiceDto: CreateInvoiceDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.invoicesService.createInvoice(createInvoiceDto, organizationId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.invoicesService.findAll(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.invoicesService.findOne(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateInvoiceDto: UpdateInvoiceDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.invoicesService.updateInvoice(id, updateInvoiceDto, organizationId);
  }

  @Post(':id/status')
  changeStatus(
    @Param('id') id: string,
    @Body() changeStatusDto: ChangeStatusDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.invoicesService.changeStatus(id, changeStatusDto.status, organizationId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.invoicesService.softDelete(id, organizationId);
  }

  @Get(':id/payments')
  getPayments(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = req.user;
    return this.paymentsService.findByInvoice(id, user);
  }
}
