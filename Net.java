package uz.qunduz.jang;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** One TCP connection between two phones on the same Wi-Fi. Messages are single lines of text. */
public class Net {
    public interface Listener { void on(String type, String data); }

    private static final int PORT = 47777;
    private final Listener listener;
    private final ExecutorService sender = Executors.newSingleThreadExecutor();
    private ServerSocket server;
    private Socket socket;
    private PrintWriter out;
    private int generation;

    public Net(Listener listener) { this.listener = listener; }

    public synchronized void host() {
        close();
        final int mine = generation;
        try {
            server = new ServerSocket();
            server.setReuseAddress(true);
            server.bind(new InetSocketAddress(PORT));
        } catch (IOException e) {
            listener.on("error", String.valueOf(e.getMessage()));
            return;
        }
        final ServerSocket s = server;
        new Thread(() -> {
            try {
                serve(s.accept(), mine);
            } catch (IOException e) {
                report(mine, "error", String.valueOf(e.getMessage()));
            }
        }).start();
    }

    public synchronized void join(final String ip) {
        close();
        final int mine = generation;
        new Thread(() -> {
            try {
                Socket s = new Socket();
                s.connect(new InetSocketAddress(ip.trim(), PORT), 6000);
                serve(s, mine);
            } catch (Exception e) {
                report(mine, "error", String.valueOf(e.getMessage()));
            }
        }).start();
    }

    private void serve(Socket s, int mine) throws IOException {
        synchronized (this) {
            if (mine != generation) { s.close(); return; }
            s.setTcpNoDelay(true);
            socket = s;
            out = new PrintWriter(new java.io.OutputStreamWriter(s.getOutputStream(), StandardCharsets.UTF_8), false);
        }
        report(mine, "open", "");
        try {
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
            String line;
            while ((line = in.readLine()) != null) report(mine, "msg", line);
        } catch (IOException ignored) {
            // the other phone went away
        }
        report(mine, "closed", "");
    }

    private synchronized void report(int mine, String type, String data) {
        if (mine == generation) listener.on(type, data);
    }

    public void send(final String line) {
        final PrintWriter w;
        synchronized (this) { w = out; }
        if (w == null) return;
        sender.execute(() -> { w.print(line); w.print('\n'); w.flush(); });
    }

    public synchronized void close() {
        generation++;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
        try { if (server != null) server.close(); } catch (IOException ignored) { }
        socket = null;
        server = null;
        out = null;
    }

    public static String addresses() {
        List<String> found = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        // Wi-Fi and hotspot interfaces first
                        if (n.getName().startsWith("wlan") || n.getName().startsWith("ap")) found.add(0, a.getHostAddress());
                        else found.add(a.getHostAddress());
                    }
                }
            }
        } catch (IOException ignored) { }
        return String.join(", ", found);
    }
}
