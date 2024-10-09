import { Component, HostListener, OnInit } from '@angular/core';
import { User } from '../user.model';
import { UserApiService } from '../user-api.service';
import { AuthService } from '../../services/auth.service';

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

  showUserDialog = false;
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

  sortingColumn: string | null = null;;
  sortingDirection: string | null = null;

  userInputTerm: string;
  readInputTerm: string;
  newUserReadInputTerm: string;

  filterArchived: string = "Aktivní";
  filterArchivedOptions = ["Archivovaní", "Aktivní", "Všichni"];

  identityProviders: string[] = [];
  filteredIdentityProviders: string[] = [];
  libraries: string[] = [];
  adminRights: string[] = ["ADMIN_READ", "ADMIN_WRITE", "READ_ALL", "WRITE_ALL"];

  newUserEmail: string = "";
  newUserName: string = "";
  newUserInstitution: string = "";
  newUserAccessRights: string[] = [];

  constructor(
    private userApi: UserApiService,
    public authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadUsers();
    this.sortingColumn = localStorage.getItem('sortingColumn');
    this.sortingDirection = localStorage.getItem('sortingDirection');

    if (this.usersLoaded) {
      this.filterByArchived();
    }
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
    else if (this.sortingColumn === "institution") {
      this.sortByInstitution();
    }
    else if (this.sortingColumn === "lastModified") {
      this.sortByLastModified();
    }
    else {
      this.changeSorting('lastModified');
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
  sortByInstitution() {
    if (this.sortingDirection === 'asc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => a.institution.localeCompare(b.institution));
    } else if (this.sortingDirection === 'desc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => b.institution.localeCompare(a.institution));
    }
  }

  sortByLastModified() {
    if (this.sortingDirection === 'asc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
    } else if (this.sortingDirection === 'desc') {
      this.sortedUsers = [...this.sortedUsers].sort((a, b) => new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime());
    }
  }

  editUser() {
    if (!this.editUserRequiredFilled()) {
      return;
    }
    let updatePromises = [];
    let changed = false;

    if (this.selectedUser.name !== this.newUserName) {
      changed = true;
      updatePromises.push(
        this.userApi.changeUserName(this.selectedUser.id, this.newUserName)
          .toPromise()
          .then(user => {
            this.selectedUser.name = this.newUserName;
          })
      );
    }

    if (this.selectedUser.institution !== this.newUserInstitution) {
      changed = true;
      updatePromises.push(
        this.userApi.changeUserInstitution(this.selectedUser.id, this.newUserInstitution)
          .toPromise()
          .then(user => {
            this.selectedUser.institution = this.newUserInstitution;
          })
      );
    }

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
          this.showUserDialog = true;
          this.newUserEmail = '';
          this.newUserName = '';
          this.newUserInstitution = '';
          this.newUserAccessRights = [];
        })
        .catch(error => {
          this.showLoadingDialog = false;
          this.showErrorDialog = true;
          this.dialogErrorMessage = error.error?.error || 'An error occurred while saving the changes. Please try again.';
        });
    } else {
      this.showUserDialog = true;
      this.showEditUserDialog = false;
    }
  }

  arraysEqual(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((val, index) => val === b[index]);
  }


  closeAnyDialog() {
    // this.selectedUser = undefined;
    this.showUserDialog = false;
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
    this.newUserInstitution = '';
    this.newUserAccessRights = [];
  }

  selectAll(event: any) {
    event.target.select();
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }

  onUserClick(user: User) {
    this.selectedUser = structuredClone(user);
    this.showUserDialog = true;
  }

  onEditUserClicked() {
    this.showUserDialog = false;
    this.newUserName = this.selectedUser.name;
    this.newUserInstitution = this.selectedUser.institution;
    this.newUserAccessRights = [...this.selectedUser.accessRights];
    this.showEditUserDialog = true;
  }

  // onArchiveUserClicked(user: User) {
  //   this.closeAnyDialog();
  //   this.selectedUser = structuredClone(user);
  //   this.showArchiveConfirmationDialog = true;
  // }

  // archiveUser() {
  //   this.showArchiveConfirmationDialog = false;
  //   this.showLoadingDialog = true;
  //   this.userApi.archiveUser(this.selectedUser.login).subscribe((user) => {
  //     this.showLoadingDialog = false;
  //     this.selectedUser = structuredClone(user);
  //     this.saveChangedUsersInLists(user);
  //     this.filterByArchived();
  //     this.showUserDialog = true;
  //   });
  // }

  // onRestoreUserClicked(user: User) {
  //   this.closeAnyDialog();
  //   this.selectedUser = structuredClone(user);
  //   this.showRestoreConfirmationDialog = true;
  // }

  // restoreUser() {
  //   this.showRestoreConfirmationDialog = false;
  //   this.showLoadingDialog = true;
  //   this.userApi.restoreUser(this.selectedUser.login).subscribe((user) => {
  //     this.showLoadingDialog = false;
  //     this.selectedUser = structuredClone(user);
  //     this.saveChangedUsersInLists(user);
  //     this.filterByArchived();
  //     this.showUserDialog = true;
  //   });
  // }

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

  onReadInputChange() {
    if (this.readInputTerm !== '') {
      this.filterByReadInput(this.readInputTerm);
    }
  }

  onNewUserReadInputChange() {
    if (this.newUserReadInputTerm !== '') {
      this.filterByReadInput(this.newUserReadInputTerm);
    }
  }

  newUserRequiredFilled() {
    return this.newUserEmail.length !== 0 && this.newUserName.length !== 0 && this.newUserInstitution.length !== 0;
  }

  editUserRequiredFilled() {
    return this.newUserName.length !== 0 && this.newUserInstitution.length !== 0;
  }

  filterByReadInput(input: string) {
    this.filteredIdentityProviders = this.identityProviders.filter(provider =>
      provider.toLowerCase().includes(input.toLowerCase())
    );
  }

  filterByUserInput(input: string) {
    const lowercasedInput = input.toLowerCase();
    this.sortedUsers = this.users.filter(user =>
      user.email.toLowerCase().includes(lowercasedInput) ||
      user.name.toLowerCase().includes(lowercasedInput) ||
      user.institution.toLowerCase().includes(lowercasedInput) ||
      user.accessRights.some(right => right.toLowerCase().includes(lowercasedInput))
    );
    this.sort();
  }

  selectArchivedOption(option: string) {
    this.filterArchived = option;
    this.filterByArchived();
  }

  filterByArchived() {
    if (this.filterArchived === 'Archivovaní') {
      this.sortedUsers = this.users.filter(user =>
        user.archived
      );
    }
    else if (this.filterArchived === 'Aktivní') {
      this.sortedUsers = this.users.filter(user =>
        !user.archived
      );
    }
    else if (this.filterArchived === 'Všichni') {
      this.sortedUsers = this.users;
    }
    this.sort();
  }

  hasUserRight(userRights: string[], right: string) {
    return userRights.includes(right);
  }

  toggleUserRight(right: string) {
    const index = this.selectedUser.accessRights.indexOf(right);
    if (index === -1) {
      this.selectedUser.accessRights.push(right);
    } else {
      this.selectedUser.accessRights.splice(index, 1);
    }
  }

  toggleNewUserRight(right: string) {
    const index = this.newUserAccessRights.indexOf(right);
    if (index === -1) {
      this.newUserAccessRights.push(right);
    } else {
      this.newUserAccessRights.splice(index, 1);
    }
  }

  onResetPasswordClicked() {
    this.showUserDialog = false;
    this.showPasswordResetDialog = true;
  }

  resetPassword() {
    this.showPasswordResetDialog = false;
    this.showLoadingDialog = true;
    this.userApi.resetUserPassword(this.selectedUser.id).subscribe((user) => {
      this.showLoadingDialog = false;
      // this.selectedUser = undefined;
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
    this.userApi.createUser(this.newUserEmail, this.newUserName, this.newUserInstitution, this.newUserAccessRights).subscribe((user) => {

      this.users.push({ ...user });
      this.sortedUsers.push({ ...user });

      this.showLoadingDialog = false;
      this.newUserEmail = '';
      this.newUserName = '';
      this.newUserInstitution = '';
      this.newUserAccessRights = [];
      this.passwordUser = user;
      this.filterByArchived();
      this.showUserCreatedDialog = true;
    },
      (error) => {
        this.showLoadingDialog = false;
        this.showErrorDialog = true;
        this.dialogErrorMessage = error.error.error || 'An error occurred while creating the user. Please try again.';
        console.error(error);
      }
    );
  }

  getVisibleRights(accessRights: string[]): string[] {
    return accessRights.length > 3 ? accessRights.slice(0, 3) : accessRights;
  }
}
