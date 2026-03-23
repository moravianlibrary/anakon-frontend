import { Component, HostListener, OnInit } from '@angular/core';
import { User } from '../user.model';
import { UserApiService } from '../user-api.service';
import { AuthService } from '../../services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { MarcLibrariesService } from '../../services/marc-libraries.service';
import { UsersService } from '../users.service';
import { ScopedGroupConfig } from '../users-rights.model';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit {

  users: User[] = [];
  sortedUsers: User[] = [];
  usersLoaded: boolean = false;

  selectedUser: User;
  passwordUser: User;

  showEditUserDialog = false;
  showPasswordResetDialog = false;
  showPasswordChangedDialog = false;
  showRestoreConfirmationDialog = false;
  showArchiveConfirmationDialog = false;
  showCreateUserDialog = false;
  showUserCreatedDialog = false;
  showLoadingDialog = false;
  showErrorDialog = false;

  dialogErrorMessage: string = '';

  sortingColumn: string | null = null;
  sortingDirection: string | null = null;

  userInputTerm: string;

  filterArchived: string = "Aktivní";
  filterArchivedOptions = ["Archivovaní", "Aktivní", "Všichni"];

  adminRights: string[] = ["MARC", "KRAMERIUS", "DTD", "USERS"];

  newUserEmail: string = "";
  newUserName: string = "";
  newUserAccessRights: string[] = [];

  private openGroups = new Set<string>();

  rightGroups: ScopedGroupConfig[] = [];

  selectedIndex = -1;
  selectedUserLogin: string | null = null;
  sidePanelOpen = false;


  constructor(
    private userApi: UserApiService,
    public authService: AuthService,
    private translate: TranslateService,
    private marcLibrariesService: MarcLibrariesService,
    public usersService: UsersService
  ) { }

  ngOnInit(): void {
    this.loadUsers();

    this.sortingColumn = localStorage.getItem('sortingColumn');
    this.sortingDirection = localStorage.getItem('sortingDirection');

    if (this.usersLoaded) {
      this.filterByArchived();
    }

    this.loadRightGroups();
  }

  private loadRightGroups() {
    this.marcLibrariesService.getLibrariesWithBases().subscribe(map => {
      this.rightGroups = this.usersService.buildRightGroupsFromLibrariesMap(map || {});
    });
  }

  loadUsers() {
    this.userApi.getUsers().subscribe((users) => {
      this.users = users;
      this.sortedUsers = users;
      this.usersLoaded = true;
      this.filterByArchived();
    });
  }

  changeSorting(column: string) {
    if (this.sortingDirection === undefined) {
      this.sortingDirection = 'desc';
    }
    else {
      if (column === this.sortingColumn) {
        if (this.sortingDirection === 'asc') {
          this.sortingDirection = 'desc';
        }
        else {
          this.sortingDirection = 'asc';
        }
      }
      else {
        this.sortingDirection = 'asc';
      }
    }

    localStorage.setItem('sortingColumn', column);
    localStorage.setItem('sortingDirection', this.sortingDirection);
    this.sortingColumn = column;
    this.sort();
  }

  sort() {
    if (this.sortingColumn === "email") {
      this.sortByEmail();
    }
    else if (this.sortingColumn === "name") {
      this.sortByName();
    }
    else if (this.sortingColumn === "lastModified") {
      this.sortByLastModified();
    }
    else if (this.sortingColumn === "marcQueriesCount") {
      this.sortByNumber("marcQueriesCount");
    }
    else if (this.sortingColumn === "krameriusQueriesCount") {
      this.sortByNumber("krameriusQueriesCount");
    }
    else if (this.sortingColumn === "marcHistoryCount") {
      this.sortByNumber("marcHistoryCount");
    }
    else if (this.sortingColumn === "krameriusHistoryCount") {
      this.sortByNumber("krameriusHistoryCount");
    }
    else {
      this.changeSorting('lastModified');
    }
    this.restoreSelection();
  }

  sortByNumber(column: keyof User) {
    if (this.sortingDirection === 'asc') {
      this.sortedUsers = [...this.sortedUsers].sort((a: any, b: any) => (a[column] || 0) - (b[column] || 0));
    } else if (this.sortingDirection === 'desc') {
      this.sortedUsers = [...this.sortedUsers].sort((a: any, b: any) => (b[column] || 0) - (a[column] || 0));
    }
  }

  sortByEmail() {
    if (this.sortingDirection === 'asc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => a.email.localeCompare(b.email));
    } else if (this.sortingDirection === 'desc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => b.email.localeCompare(a.email));
    }
  }

  sortByName() {
    if (this.sortingDirection === 'asc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => a.name.localeCompare(b.name));
    } else if (this.sortingDirection === 'desc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => b.name.localeCompare(a.name));
    }
  }

  sortByLastModified() {
    if (this.sortingDirection === 'asc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime());
    } else if (this.sortingDirection === 'desc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());

    }
  }

  onRowClick(user: User, index: number) {
    this.selectedIndex = index;
    this.selectedUserLogin = user.login;
    this.selectedUser = structuredClone(user);
    this.sidePanelOpen = true;
  }

  selectByIndex(index: number) {
    if (index < 0 || index >= this.sortedUsers.length) return;

    const user = this.sortedUsers[index];
    this.selectedIndex = index;
    this.selectedUserLogin = user.login;
    this.selectedUser = structuredClone(user);
    this.sidePanelOpen = true;

    setTimeout(() => {
      const rows = document.querySelectorAll('.table-body .table-row');
      const el = rows.item(index) as HTMLElement | null;
      el?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  closeSidePanel() {
    this.sidePanelOpen = false;
    this.selectedUserLogin = null;
  }


  onEditUserFromPanel() {
    this.onEditUserClicked();
  }

  onResetPasswordFromPanel() {
    this.onResetPasswordClicked();
  }


  editUser() {
    let updatePromises = [];
    let changed = false;

    if (!this.arraysEqual(this.selectedUser.accessRights, this.newUserAccessRights)) {
      changed = true;
      updatePromises.push(
        this.userApi.changeUserRights(this.selectedUser.id, this.newUserAccessRights)
          .toPromise()
          .then(user => {
            this.selectedUser.accessRights = this.newUserAccessRights;
          })
      );
    }

    if (changed) {
      this.showLoadingDialog = true;
      Promise.all(updatePromises)
        .then(() => {
          this.saveChangedUsersInLists(this.selectedUser);
          this.showLoadingDialog = false;
          this.showEditUserDialog = false;
          this.newUserEmail = '';
          this.newUserName = '';
          this.newUserAccessRights = [];
        })
        .catch(error => {
          this.showLoadingDialog = false;
          this.showErrorDialog = true;
          this.dialogErrorMessage =
            error.error?.error || this.translate.instant('users.errors.save_changes');
        });
    } else {
      this.showEditUserDialog = false;
    }
  }

  arraysEqual(a: string[], b: string[]): boolean {
    const A = [...(a || [])].map(x => (x || '').toUpperCase()).sort();
    const B = [...(b || [])].map(x => (x || '').toUpperCase()).sort();
    return A.length === B.length && A.every((v, i) => v === B[i]);
  }

  closeAnyDialog() {
    this.showEditUserDialog = false;
    this.showPasswordResetDialog = false;
    this.showPasswordChangedDialog = false;
    this.showRestoreConfirmationDialog = false;
    this.showArchiveConfirmationDialog = false;
    this.showCreateUserDialog = false;
    this.showUserCreatedDialog = false;
    this.showLoadingDialog = false;
    this.showErrorDialog = false;
    this.dialogErrorMessage = '';
    this.newUserEmail = '';
    this.newUserName = '';
    this.newUserAccessRights = [];
  }

  selectAll(event: any) {
    event.target.select();
  }

  onUserClick(user: User) {
    this.selectedUser = structuredClone(user);
  }

  onEditUserClicked() {
    this.newUserName = this.selectedUser.name;
    this.newUserAccessRights = [...this.selectedUser.accessRights];
    this.showEditUserDialog = true;
  }

  saveChangedUsersInLists(changedUser: User) {
    const index = this.users.findIndex(u => u.login === changedUser.login);
    if (index !== -1) {
      this.users[index] = { ...changedUser };
    }
    const index2 = this.sortedUsers.findIndex(u => u.login === changedUser.login);
    if (index2 !== -1) {
      this.sortedUsers[index2] = { ...changedUser };
    }
  }

  onUserInputChange() {
    if (this.userInputTerm === '') {
      this.sortedUsers = this.users;
      this.sort();
    }
    else {
      this.filterByUserInput(this.userInputTerm);
    }
  }

  newUserRequiredFilled() {
    return this.newUserEmail.length !== 0 && this.newUserName.length !== 0;
  }

  editUserRequiredFilled() {
    return this.newUserName.length !== 0;
  }


  filterByUserInput(input: string) {
    const lowercasedInput = (input || '').toLowerCase();

    this.sortedUsers = this.users.filter(user =>
      (user.email || '').toLowerCase().includes(lowercasedInput) ||
      (user.name || '').toLowerCase().includes(lowercasedInput) ||
      this.usersService.getMainRights(user.accessRights).some(r => r.toLowerCase().includes(lowercasedInput))
    );

    this.sort();
  }


  selectArchivedOption(option: string) {
    this.filterArchived = option;
    this.filterByArchived();
  }

  filterByArchived() {
    if (this.filterArchived === 'Archivovaní') {
      this.sortedUsers = this.users.filter(user => user.archived);
    }
    else if (this.filterArchived === 'Aktivní') {
      this.sortedUsers = this.users.filter(user => !user.archived);
    }
    else if (this.filterArchived === 'Všichni') {
      this.sortedUsers = this.users;
    }
    this.sort();
  }

  isGroupOpen(key: string): boolean {
    return this.openGroups.has(key);
  }

  toggleGroupOpen(key: string, ev?: Event) {
    ev?.stopPropagation();
    if (this.openGroups.has(key)) {
      this.openGroups.delete(key);
    } else {
      this.openGroups.add(key);
    }
  }

  private restoreSelection() {
    if (!this.selectedUserLogin) return;
    const idx = this.sortedUsers.findIndex(u => u.login === this.selectedUserLogin);
    if (idx === -1) {
      this.selectedIndex = -1;
      this.sidePanelOpen = false;
      return;
    }
    this.selectedIndex = idx;
  }


  onResetPasswordClicked() {
    this.showPasswordResetDialog = true;
  }

  resetPassword() {
    this.showPasswordResetDialog = false;
    this.showLoadingDialog = true;
    this.userApi.resetUserPassword(this.selectedUser.id).subscribe((user) => {
      this.showLoadingDialog = false;
      this.passwordUser = user;
      this.showPasswordChangedDialog = true;
    });
  }

  onAddUserClicked() {
    this.closeAnyDialog();
    this.showCreateUserDialog = true;
  }

  createUser() {
    if (!this.newUserRequiredFilled()) {
      return;
    }
    this.showCreateUserDialog = false;
    this.showLoadingDialog = true;
    this.userApi.createUser(this.newUserEmail, this.newUserName, this.newUserAccessRights).subscribe((user) => {

      this.users.push({ ...user });
      this.sortedUsers.push({ ...user });

      this.showLoadingDialog = false;
      this.newUserEmail = '';
      this.newUserName = '';
      this.newUserAccessRights = [];
      this.passwordUser = user;
      this.filterByArchived();
      this.showUserCreatedDialog = true;
    },
      (error) => {
        this.showLoadingDialog = false;
        this.showErrorDialog = true;
        this.dialogErrorMessage =
          error.error?.error || this.translate.instant('users.errors.create_user');
        console.error(error);
      }
    );
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboard(event: KeyboardEvent) {
    const anyDialogOpen =
      this.showEditUserDialog ||
      this.showPasswordResetDialog ||
      this.showPasswordChangedDialog ||
      this.showCreateUserDialog ||
      this.showUserCreatedDialog ||
      this.showLoadingDialog ||
      this.showErrorDialog;

    if (anyDialogOpen) return;

    const ae = document.activeElement as HTMLElement | null;
    const isTyping =
      ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable);

    if (isTyping) return;

    if (this.sidePanelOpen) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = this.selectedIndex === -1 ? 0 : Math.min(this.selectedIndex + 1, this.sortedUsers.length - 1);
        this.selectByIndex(next);
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = this.selectedIndex === -1 ? 0 : Math.max(this.selectedIndex - 1, 0);
        this.selectByIndex(prev);
      }
    }

    if (event.key === 'Escape' && this.sidePanelOpen) {
      this.closeSidePanel();
    }
  }

}
