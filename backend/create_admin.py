
from getpass import getpass

from sqlalchemy import select
from sqlalchemy.orm import Session
from pwdlib import PasswordHash

from app.database import engine
from app.services.inspection_store import User

password_hash = PasswordHash.recommended()


def main():
    print("\nBuildSure AI - Create Administrator\n")

    full_name = input("Administrator name: ").strip()
    email = input("Administrator email: ").strip().lower()

    password = getpass("Administrator password: ")
    confirm_password = getpass("Confirm password: ")

    if len(full_name) < 2:
        print("Error: Enter a valid name.")
        return

    if len(password) < 8:
        print("Error: Password must contain at least 8 characters.")
        return

    if password != confirm_password:
        print("Error: Passwords do not match.")
        return

    with Session(engine) as session:

        user = session.scalar(
            select(User).where(User.email == email)
        )

        if user is not None:
            if user.role == "admin":
                print("This account is already an administrator.")
                return

            confirmation = input(
                "This account exists. Type PROMOTE to make it an admin: "
            )

            if confirmation != "PROMOTE":
                print("No changes made.")
                return

            user.role = "admin"
            user.full_name = full_name
            user.hashed_password = password_hash.hash(password)

        else:
            user = User(
                full_name=full_name,
                email=email,
                hashed_password=password_hash.hash(password),
                role="admin",
            )
            session.add(user)

        session.commit()

        print("\nAdministrator account created successfully.")
        print("Email:", email)
        print("Role: admin")


if __name__ == "__main__":
    main()
