import express from "express";
import type { NextFunction, Request, Response } from "express";
import songRoutes from "./routes/song.routes";
import { errorHandler } from "./middleware/error.middleware";
import authRoutes from "./routes/auth.routes";
import playlistRoutes from "./routes/playlist.routes";
import { sendSuccess } from "./utils/response.utils";
const app = express();
//object 
app.use(express.json());
// read the incoming json data nad convert it into js object 
app.use("/api/songs", songRoutes);
// for db

//const PORT = 3000;
//http routes methods
// app.get() //app.put() //app.post() //app.patch() //app.delete() //app.all()

//middleware 
//app.route(path).  //app.use()

//-----------


// Health check API
app.get("/health", (req: Request, res: Response) => {
  console.log("Health API executed");

  sendSuccess(res, {
    statusCode: 200,
    message: "Spotify server is healthy",
    data: { timestamp: new Date().toISOString() }
  });
});

//-----------


//create a interface for song object
interface Song{
    id : number,
    title : string,
    artist : string,
    album : string,
    duration : string
}
let songs: Song[] = [
    {
        id: 1,
        title: "Perfect",
        artist: "Ed Sheeran",
        album: "Divide",
        duration: "4:23"
    },
    {
        id: 2,
        title: "Shape of You",
        artist: "Ed Sheeran",
        album: "Divide",
        duration: "3:53"},
    {
        id: 3,
        title: "Blinding Lights",
        artist: "The Weeknd",
        album: "After Hours",
        duration: "3:20"
    },
    {
        id: 4,
        title: "Levitating",
        artist: "Dua Lipa",
        album: "Future Nostalgia",
        duration: "3:23"
    },
    {
        id: 5,
        title: "Cruel Summer",
        artist: "Taylor Swift",
        album: "Lover",
        duration: "2:58"
    }
];
// HTTP response your server sends back to the client
// res.send() //res.json() //res.status() //res.redirect() //res.render() //res.download() //res.sendFile()

// 2. Export pure helper functions so they can be unit tested directly
export const searchSongs = (
  songList: Song[],
  filters: { title?: string; artist?: string; album?: string }
): Song[] => {
  const { title, artist, album } = filters;

  return songList.filter((song: Song) => {
    return (
      (!title || song.title.toLowerCase().includes(title.trim().toLowerCase())) &&
      (!artist || song.artist.toLowerCase().includes(artist.trim().toLowerCase())) &&
      (!album || song.album.toLowerCase().includes(album.trim().toLowerCase()))
    );
  });
};
export const getSongsByArtist = (songList: Song[], artistName?: string): Song[] => {
  if (!artistName || artistName.trim() === "") {
    return [];
  }
  return songList.filter(
    (song: Song) => song.artist.toLowerCase() === artistName.trim().toLowerCase()
  );
};
// 1. Home route
app.get("/", (req: Request, res: Response) => {
    sendSuccess(res, {
        statusCode: 200,
        message: "Welcome to Spotify Backend!"
    });
});
// 2. Get all songs
app.get("/songs", (req: Request, res: Response) => {
    sendSuccess(res, {
        statusCode: 200,
        message: "All songs fetched successfully",
        data: {
            count: songs.length,
            songs: songs
        }
    });
});

// req.query.--- this will access the query parameters from the request URL and convert them into an object.
// req.params req.body req.headers req.cookies req.session req.ip req.method req.url req.path req.protocol req.hostname req.originalUrl

// 3. Search songs using query parameters
app.get("/songs/search", (req: Request, res: Response, next: NextFunction) => {
    const title = req.query.title as string | undefined;
    const artist = req.query.artist as string | undefined;
    const album = req.query.album as string | undefined;
    // Validate that at least one search parameter is provided
    if (
        ![title, artist, album].some(
            value => typeof value === "string" && value.trim().length > 0
        )
    ) {
        next(new Error("At least one search parameter (title, artist, album) is required"));
        return;
    }
    const result = songs.filter((song: Song) => {

        return (
            (!title || song.title.toLowerCase().includes(title.trim().toLowerCase())) &&
            (!artist || song.artist.toLowerCase().includes(artist.trim().toLowerCase())) &&
            (!album || song.album.toLowerCase().includes(album.trim().toLowerCase()))
        );

    });
    return sendSuccess(res, {
        statusCode: 200,
        message: "Search completed successfully",
        data: {
            count: result.length,
            songs: result
        }
    });
});

// 4. Get songs by artist using route parameters
app.get("/artists/:artist/songs", (req: Request, res: Response) => {

    const artistName = req.params.artist;

    const result = songs.filter((song: Song) =>
        typeof artistName === "string" &&
        song.artist.toLowerCase() === artistName.toLowerCase()
    );
    sendSuccess(res, {
        statusCode: 200,
        message: "Artist songs fetched successfully",
        data: {
            artist: artistName,
            count: result.length,
            songs: result
        }
    });
});

/*
//server lifecyle 
//app.listen(port,callback) //app.close() //app.on(event,callback)
app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}`);
});
*/

app.use("/api/auth", authRoutes);
app.use("/api/playlists", playlistRoutes);

app.use(errorHandler);
//centralized error handling middleware
// error handling is placed at the end
export default app;
