"""Who is using the app. OneSpace has no login, so there is one local user.

When login is added, only this function has to change.
"""

LOCAL_USER_ID = "local"


def get_current_user_id() -> str:
    return LOCAL_USER_ID
