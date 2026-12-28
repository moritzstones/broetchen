"""Brötchen-Termine, Mitbestellungen und Benachrichtigungen.

Anonyme Gruppe (``()``): die Gateway-Anmeldung schützt die App als Ganzes; die App kennt ihre
Nutzer über clientseitige Identitäts-Tokens im Request-Body.
"""

from fastapi.params import Depends

dependencies: tuple[Depends, ...] = ()
segment = "broetchen"
