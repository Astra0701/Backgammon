# LAN architecture

- TCP port 47000, one UTF-8 message per line (16 KB limit).
- Join: the guest sends `{"type":"join","v":2,"code","id"}`; the host answers `welcome` or `reject`. Connected is shown only after `welcome`.
- Host authoritative: the guest sends `ROLL`, `MOVE from to`, `RESTART`; the host validates and sends JSON events.
- Discovery: Wi-Fi gateway first, then a TCP scan of its /24. No UDP, no fixed addresses.
- Heartbeat every 2 s, 7 s timeout, up to 30 reconnect attempts. A reconnect receives the current state.

## Limitations

- Traffic is unencrypted; the room code is not strong security.
- Networks larger than /24 are only scanned in the guest's own /24. Client isolation or a VPN can block play.
- The match is lost if the host app is closed. A dropped guest holds the seat until the host notices (about 7 s).
- Tests cover `Lan.kt` over loopback. Android Wi-Fi code, MainActivity and two-phone play are not covered.
