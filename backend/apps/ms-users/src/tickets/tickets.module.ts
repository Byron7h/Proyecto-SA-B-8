import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogsModule } from '../log/logs.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UserEntity } from '../users/entities/user.entity';
import { TicketCommentEntity } from './entities/ticket-comment.entity';
import { TicketHistoryEntity } from './entities/ticket-history.entity';
import { TicketIncidentEntity } from './entities/ticket-incident.entity';
import { TicketIncidentTypeEntity } from './entities/ticket-incident-type.entity';
import { TicketEntity } from './entities/ticket.entity';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TicketsMetricsService } from '../observability/tickets-metrics.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TicketEntity,
      TicketCommentEntity,
      TicketHistoryEntity,
      TicketIncidentTypeEntity,
      TicketIncidentEntity,
      UserEntity,
    ]),
    LogsModule,
    NotificationsModule,
  ],
  controllers: [TicketsController],
  providers: [TicketsService, TicketsMetricsService],
})
export class TicketsModule {}
