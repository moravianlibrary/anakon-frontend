import { Component, EventEmitter, Input, Output } from '@angular/core';
import { User } from '../user.model';
import { UsersService } from '../users.service';

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrl: './user.component.scss'
})
export class UserComponent {
  @Input() visible = false;
  @Input() user: User | null = null;

  @Input() index = 0;
  @Input() total = 0;
  @Input() canPrev = false;
  @Input() canNext = false;

  @Output() close = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();
  @Output() resetPassword = new EventEmitter<void>();
  @Output() prev = new EventEmitter<void>();
  @Output() next = new EventEmitter<void>();

  constructor(public usersService: UsersService) { }
}

