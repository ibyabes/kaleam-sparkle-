import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { Vehicle } from './entities/vehicle.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Vehicle)
    private vehicleRepository: Repository<Vehicle>,
  ) {}

  // Customer methods
  async createCustomer(
    createCustomerDto: CreateCustomerDto,
    organizationId: string,
  ): Promise<Customer> {
    const customer = this.customerRepository.create({
      ...createCustomerDto,
      organizationId,
    });
    return this.customerRepository.save(customer);
  }

  async findAllCustomers(organizationId: string): Promise<Customer[]> {
    return this.customerRepository.find({
      where: { organizationId, isActive: true },
      relations: ['vehicles'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneCustomer(id: string, organizationId: string): Promise<Customer> {
    const customer = await this.customerRepository.findOne({
      where: { id, organizationId },
      relations: ['vehicles', 'organization'],
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID "${id}" not found`);
    }

    return customer;
  }

  async updateCustomer(
    id: string,
    updateCustomerDto: UpdateCustomerDto,
    organizationId: string,
  ): Promise<Customer> {
    const customer = await this.findOneCustomer(id, organizationId);
    Object.assign(customer, updateCustomerDto);
    return this.customerRepository.save(customer);
  }

  async softDeleteCustomer(id: string, organizationId: string): Promise<void> {
    const customer = await this.findOneCustomer(id, organizationId);
    customer.isActive = false;
    await this.customerRepository.save(customer);
  }

  // Vehicle methods
  async createVehicle(
    customerId: string,
    createVehicleDto: CreateVehicleDto,
    organizationId: string,
  ): Promise<Vehicle> {
    // Verify customer exists and belongs to organization
    const customer = await this.findOneCustomer(customerId, organizationId);

    const vehicle = this.vehicleRepository.create({
      ...createVehicleDto,
      customerId: customer.id,
    });
    return this.vehicleRepository.save(vehicle);
  }

  async findVehiclesByCustomer(
    customerId: string,
    organizationId: string,
  ): Promise<Vehicle[]> {
    // Verify customer exists and belongs to organization
    await this.findOneCustomer(customerId, organizationId);

    return this.vehicleRepository.find({
      where: { customerId, isActive: true },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneVehicle(
    vehicleId: string,
    customerId: string,
    organizationId: string,
  ): Promise<Vehicle> {
    // Verify customer belongs to organization
    await this.findOneCustomer(customerId, organizationId);

    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId, customerId },
      relations: ['customer'],
    });

    if (!vehicle) {
      throw new NotFoundException(
        `Vehicle with ID "${vehicleId}" not found for customer "${customerId}"`,
      );
    }

    return vehicle;
  }

  async updateVehicle(
    vehicleId: string,
    customerId: string,
    updateVehicleDto: UpdateVehicleDto,
    organizationId: string,
  ): Promise<Vehicle> {
    const vehicle = await this.findOneVehicle(vehicleId, customerId, organizationId);
    Object.assign(vehicle, updateVehicleDto);
    return this.vehicleRepository.save(vehicle);
  }

  async softDeleteVehicle(
    vehicleId: string,
    customerId: string,
    organizationId: string,
  ): Promise<void> {
    const vehicle = await this.findOneVehicle(vehicleId, customerId, organizationId);
    vehicle.isActive = false;
    await this.vehicleRepository.save(vehicle);
  }
}

