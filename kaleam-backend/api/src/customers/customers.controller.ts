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
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  // Customer routes
  @Post()
  create(@Body() createCustomerDto: CreateCustomerDto, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.createCustomer(createCustomerDto, organizationId);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.findAllCustomers(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.findOneCustomer(id, organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.updateCustomer(id, updateCustomerDto, organizationId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.softDeleteCustomer(id, organizationId);
  }

  // Vehicle routes (nested under customers)
  @Post(':id/vehicles')
  createVehicle(
    @Param('id') customerId: string,
    @Body() createVehicleDto: CreateVehicleDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.createVehicle(customerId, createVehicleDto, organizationId);
  }

  @Get(':id/vehicles')
  findVehicles(@Param('id') customerId: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.findVehiclesByCustomer(customerId, organizationId);
  }

  @Get(':id/vehicles/:vehicleId')
  findOneVehicle(
    @Param('id') customerId: string,
    @Param('vehicleId') vehicleId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.findOneVehicle(vehicleId, customerId, organizationId);
  }

  @Patch(':id/vehicles/:vehicleId')
  updateVehicle(
    @Param('id') customerId: string,
    @Param('vehicleId') vehicleId: string,
    @Body() updateVehicleDto: UpdateVehicleDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.updateVehicle(
      vehicleId,
      customerId,
      updateVehicleDto,
      organizationId,
    );
  }

  @Delete(':id/vehicles/:vehicleId')
  removeVehicle(
    @Param('id') customerId: string,
    @Param('vehicleId') vehicleId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const organizationId = this.getOrganizationId(req);
    return this.customersService.softDeleteVehicle(vehicleId, customerId, organizationId);
  }
}

