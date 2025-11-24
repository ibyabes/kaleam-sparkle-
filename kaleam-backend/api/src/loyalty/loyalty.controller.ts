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
import { LoyaltyService } from './loyalty.service';
import { CreateLoyaltyProgramDto } from './dto/create-loyalty-program.dto';
import { UpdateLoyaltyProgramDto } from './dto/update-loyalty-program.dto';
import { CreateLoyaltyCardDto } from './dto/create-loyalty-card.dto';
import { UpdateLoyaltyCardDto } from './dto/update-loyalty-card.dto';
import { ChangeCardStatusDto } from './dto/change-card-status.dto';
import { SellCardDto } from './dto/sell-card.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LoyaltyCardStatus } from './entities/loyalty-card.entity';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('loyalty')
@UseGuards(JwtAuthGuard)
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  private getUser(req: AuthenticatedRequest) {
    return req.user;
  }

  // Programs

  @Post('programs')
  createProgram(@Body() createProgramDto: CreateLoyaltyProgramDto, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.createProgram(createProgramDto, user);
  }

  @Get('programs')
  findAllPrograms(@Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.findAllPrograms(user);
  }

  @Get('programs/:id')
  findOneProgram(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.findOneProgram(id, user);
  }

  @Patch('programs/:id')
  updateProgram(
    @Param('id') id: string,
    @Body() updateProgramDto: UpdateLoyaltyProgramDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);
    return this.loyaltyService.updateProgram(id, updateProgramDto, user);
  }

  @Delete('programs/:id')
  removeProgram(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.softDeleteProgram(id, user);
  }

  // Cards

  @Post('cards')
  createCard(@Body() createCardDto: CreateLoyaltyCardDto, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.createCard(createCardDto, user);
  }

  @Post('cards/sell')
  sellCard(@Body() sellCardDto: SellCardDto, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.sellCard(sellCardDto, user);
  }

  // Customer-specific routes MUST come before generic card routes to avoid route conflicts
  // NestJS matches routes in order, so specific routes must be defined first
  @Get('customers/:customerId/cards')
  findCustomerCards(@Param('customerId') customerId: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.findCustomerCards(customerId, user);
  }

  @Get('customers/:customerId/transactions')
  getCustomerTransactions(@Param('customerId') customerId: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.getCustomerTransactions(customerId, user);
  }

  @Get('cards')
  findAllCards(
    @Request() req: AuthenticatedRequest,
    @Query('customerId') customerId?: string,
    @Query('vehicleId') vehicleId?: string,
    @Query('programId') programId?: string,
    @Query('status') status?: LoyaltyCardStatus,
  ) {
    const user = this.getUser(req);
    return this.loyaltyService.findAllCards(user, {
      customerId,
      vehicleId,
      programId,
      status,
    });
  }

  @Get('cards/:id')
  findOneCard(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.findOneCard(id, user);
  }

  @Patch('cards/:id')
  updateCard(
    @Param('id') id: string,
    @Body() updateCardDto: UpdateLoyaltyCardDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);
    return this.loyaltyService.updateCard(id, updateCardDto, user);
  }

  @Post('cards/:id/status')
  changeCardStatus(
    @Param('id') id: string,
    @Body() changeStatusDto: ChangeCardStatusDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = this.getUser(req);
    return this.loyaltyService.changeCardStatus(id, changeStatusDto.status, user);
  }

  @Get('cards/:id/transactions')
  getCardTransactions(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.getCardTransactions(id, user);
  }

  // Work Orders

  @Post('work-orders/:id/apply')
  applyLoyaltyForWorkOrder(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.applyLoyaltyForWorkOrder(id, user);
  }

  // Validation
  @Get('cards/:id/validate')
  validateCard(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.getUser(req);
    return this.loyaltyService.validateCard(id, user);
  }
}

