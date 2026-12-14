using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.Input;
using Hackathon.Utility;
using Hackathon.GameObjects;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Media;

namespace Hackathon.Screens
{
    class InGameScreen : Screen
    {
        public static KeyboardControl KeyboardControl;
        public static Vector2 ScreenPosition;

        #region Units

        public static Player player;
        public static List<Creep> creeps;
        public static int MaxNumberOfCreeps = 100;
        public static List<Projectile> projectiles;

        // Buildings
        public static List<Tower> towers;
        public static List<Barrack> barracks;
        Shop shop;

        #endregion

        public static bool Rush = false;

        // Map
        public static Map map;
        public static MiniMap miniMap;

        public static int NumOfControlPoints;
        public static ControlPoint[] ControlPoints;
        public static int[,] ControlPointsGraph;
        public static List<int>[] ControlPointsGraphList;

        public static int guardianTowers;

        public static double lastClick = 0;
        public static double firingSpeed = 0.2;

        // Health textures

        public static Texture2D healthBlack;
        public static Texture2D healthRed;
        public static Texture2D healthGreen;

        // Textures
        public static Texture2D BulletTexture, BulletTexture01, BulletTexture02, BulletTexture03, TriangleBulletTexture, CloudBulletTexture, TowerBulletTexture;
        public static Texture2D towerTexture, towerGlavnaTexture, towerOverlayTexture;
        public static Texture2D barrackTexture, barrackGlavniTexture, barrackOverlayTexture;
        public static Texture2D creepTexture, creepOverlayTexture;
        public static Texture2D cloudTexture, cloudOverlayTexture;
        public static Texture2D bladeTexture, bladeOverlayTexture;
        public static Texture2D infoTexture;
        public static Texture2D rangeTexture;
        public static Texture2D cursorTexture;

        // Item textures
        public static Texture2D PotionTexture, BlasterTexture, BootsTexture, NecklaceTexture, GogglesTexture, BoosterTexture;

        // Paths
        List<Path> paths1, paths2, paths3, paths4, paths5;

        // Sound
        Song song;

        StatsBar statsBar;

        #region Fields

        // Game Content
        ContentManager Content;

        #endregion

        public InGameScreen(ContentManager Content, EventHandler ScreenEvent)
            : base(ScreenEvent)
        {
            this.Content = Content;
            Restart();
        }

        public void Restart()
        {
            KeyboardControl = Game1.keyboardControl;
            creeps = new List<Creep>();
            towers = new List<Tower>();
            barracks = new List<Barrack>();
            projectiles = new List<Projectile>();

            LoadTextures();
            InitializeControlPointsAndGraph();
            InitializeCreepPaths();
            InitializeBuildings();
            InitializeHealthBar();

            //    LoadSounds();

            ScreenPosition = new Vector2();

            if (Rush)
            {
                map = new Map(Content, @"Assets\Maps\rush", @"Assets\Maps\rush-overlay");
                miniMap = new MiniMap(Content, @"Assets\Maps\rush-minimap");
                song = Content.Load<Song>(@"Assets\song");
                MediaPlayer.IsRepeating = true;
                MediaPlayer.Play(song);
            }
            else
            {
                map = new Map(Content, @"Assets\Maps\mapa3", @"Assets\Maps\map2-overlay");
                miniMap = new MiniMap(Content, @"Assets\Maps\map2-minimap");
            }

            player = new Player(Content.Load<Texture2D>(@"Assets\Units\player_sprite"), Content.Load<Texture2D>(@"Assets\Units\player2-overlay2"));
            shop = new Shop(Content.Load<Texture2D>(@"Assets\shop"));
            statsBar = new StatsBar();

            if (Rush)
            {
                player.maxHealth = player.health = 500;
                player.items.Add(shop.items[1]);
                player.items.Add(shop.items[2]);
                player.items.Add(shop.items[4]);
            }

            updateScreenPosition(); // Depends on the player's position
        }

        private void InitializeHealthBar()
        {
            healthBlack = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            healthBlack.SetData(new[] { Color.Black });
            healthRed = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            healthRed.SetData(new[] { Color.Red });
            healthGreen = new Texture2D(Game1.graphics.GraphicsDevice, 1, 1);
            healthGreen.SetData(new[] { Color.LimeGreen });
        }

        private void LoadTextures()
        {
            towerTexture = Content.Load<Texture2D>(@"Assets\tower_sprite");
            towerOverlayTexture = Content.Load<Texture2D>(@"Assets\tower");
            towerGlavnaTexture = Content.Load<Texture2D>(@"Assets\tower_glavna_sprite");

            barrackTexture = Content.Load<Texture2D>(@"Assets\barrack");
            barrackOverlayTexture = Content.Load<Texture2D>(@"Assets\barrack-overlay");
            barrackGlavniTexture = Content.Load<Texture2D>(@"Assets\barrackGlavni");

            BulletTexture = Content.Load<Texture2D>(@"Assets\bullet");
            BulletTexture01 = Content.Load<Texture2D>(@"Assets\bullet01");
            BulletTexture02 = Content.Load<Texture2D>(@"Assets\bullet02");
            BulletTexture03 = Content.Load<Texture2D>(@"Assets\bullet03");
            TriangleBulletTexture = Content.Load<Texture2D>(@"Assets\triangle-bullet");
            CloudBulletTexture = Content.Load<Texture2D>(@"Assets\cloud-bullet");
            TowerBulletTexture = Content.Load<Texture2D>(@"Assets\tower-bullet");
            creepTexture = Content.Load<Texture2D>(@"Assets\Units\4way-sprite");
            creepOverlayTexture = Content.Load<Texture2D>(@"Assets\Units\4way-overlay");
            cloudTexture = Content.Load<Texture2D>(@"Assets\Units\cloud-sprite");
            cloudOverlayTexture = Content.Load<Texture2D>(@"Assets\Units\cloud-sprite-overlay");
            bladeTexture = Content.Load<Texture2D>(@"Assets\Units\blade-sprite");
            bladeOverlayTexture = Content.Load<Texture2D>(@"Assets\Units\blade-sprite-overlay");
            infoTexture = Content.Load<Texture2D>(@"Assets\info-bar");
            rangeTexture = Content.Load <Texture2D>(@"Assets\range");

            cursorTexture = Content.Load<Texture2D>(@"Assets\kursor");

            // Items
            PotionTexture = Content.Load<Texture2D>(@"Assets\1");
            BlasterTexture = Content.Load<Texture2D>(@"Assets\2");
            BootsTexture = Content.Load<Texture2D>(@"Assets\3");
            NecklaceTexture = Content.Load<Texture2D>(@"Assets\4");
            GogglesTexture = Content.Load<Texture2D>(@"Assets\5");
            BoosterTexture = Content.Load<Texture2D>(@"Assets\6");
        }

        private void InitializeBuildings()
        {
            if (Rush)
            {
                // Barracks

                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(50, 50), paths1, 2000));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(1900, 50), paths1, 1000));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(3800, 50), paths1, 2000));

                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(50, 1900), paths1, 1000));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(3800, 1900), paths1, 1000));

                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(50, 3800), paths1, 2000));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(1900, 3800), paths1, 1000));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(3800, 3800), paths1, 2000));
            }
            else
            {
                // Towers
                towers.Add(new Tower(towerTexture, towerOverlayTexture, 160, 160, new Vector2(2049 - 80, 3070 - 80), 15));
                towers.Add(new Tower(towerTexture, towerOverlayTexture, 160, 160, new Vector2(3345, 3897), 15));

                // Towers glavni
                towers.Add(new Tower(towerGlavnaTexture, towerOverlayTexture, 160, 160, new Vector2(3300 - 80, 355 - 80), 15, 1500));
                towers.Add(new Tower(towerGlavnaTexture, towerOverlayTexture, 160, 160, new Vector2(3460 - 80, 515 - 80), 15, 1500));
                towers.Add(new Tower(towerGlavnaTexture, towerOverlayTexture, 160, 160, new Vector2(3300 - 80, 675 - 80), 15, 1500));
                towers.Add(new Tower(towerGlavnaTexture, towerOverlayTexture, 160, 160, new Vector2(3140 - 80, 515 - 80), 15, 1500));

                guardianTowers = 4;

                // Barracks
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(1, 1), paths1));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(45, 3800), paths2));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(1673, 2265), paths3));
                barracks.Add(new Barrack(barrackTexture, barrackOverlayTexture, 244, 244, new Vector2(3257, 1813), paths4));

                // Barracks glavni
                barracks.Add(new Barrack(barrackGlavniTexture, barrackGlavniTexture, barrackGlavniTexture.Width, barrackGlavniTexture.Height, new Vector2(3300 - barrackGlavniTexture.Width / 2, 515 - barrackGlavniTexture.Height / 2), paths5, 5000));
            }
        }

        private void InitializeCreepPaths()
        {
            paths1 = new List<Path>();
            paths2 = new List<Path>();
            paths3 = new List<Path>();
            paths4 = new List<Path>();
            paths5 = new List<Path>();

            // Barrack 1
            Path path1 = new Path();
            path1.Add(ControlPoints[15]);
            path1.Add(ControlPoints[11]);
            path1.Add(ControlPoints[10]);
            path1.Add(ControlPoints[5]);

            paths1.Add(path1);

            if (!Rush)
            {

                Path path2 = new Path();
                path2.Add(ControlPoints[15]);
                path2.Add(ControlPoints[14]);
                path2.Add(ControlPoints[13]);
                path2.Add(ControlPoints[12]);
                path2.Add(ControlPoints[5]);

                paths1.Add(path2);

                Path path3 = new Path();
                path3.Add(ControlPoints[1]);
                path3.Add(ControlPoints[10]);
                path3.Add(ControlPoints[5]);
                path3.Add(ControlPoints[12]);

                paths2.Add(path3);
                
                // Barrack 2
                Path path4 = new Path();
                path4.Add(ControlPoints[1]);
                path4.Add(ControlPoints[2]);
                path4.Add(ControlPoints[3]);
                path4.Add(ControlPoints[5]);
                path4.Add(ControlPoints[12]);
                path4.Add(ControlPoints[13]);
                path4.Add(ControlPoints[18]);

                paths2.Add(path4);


                Path path14 = new Path();
                path14.Add(ControlPoints[1]);
                path14.Add(ControlPoints[2]);
                path14.Add(ControlPoints[4]);
                path14.Add(ControlPoints[29]);
                path14.Add(ControlPoints[31]);

                paths2.Add(path14);

                Path path15 = new Path();
                path15.Add(ControlPoints[1]);
                path15.Add(ControlPoints[10]);
                path15.Add(ControlPoints[5]);
                path15.Add(ControlPoints[6]);
                path15.Add(ControlPoints[7]);
                path15.Add(ControlPoints[9]);

                paths2.Add(path15);

                // Barrack 3
                Path path5 = new Path();
                path5.Add(ControlPoints[21]);
                path5.Add(ControlPoints[20]);
                path5.Add(ControlPoints[18]);
                path5.Add(ControlPoints[13]);
                path5.Add(ControlPoints[12]);
                path5.Add(ControlPoints[5]);

                paths3.Add(path5);

                Path path6 = new Path();
                path6.Add(ControlPoints[21]);
                path6.Add(ControlPoints[20]);
                path6.Add(ControlPoints[19]);
                path6.Add(ControlPoints[17]);

                paths3.Add(path6);

                Path path7 = new Path();
                path7.Add(ControlPoints[21]);
                path7.Add(ControlPoints[27]);
                path7.Add(ControlPoints[26]);
                path7.Add(ControlPoints[30]);
                path7.Add(ControlPoints[28]);
                path7.Add(ControlPoints[9]);
                path7.Add(ControlPoints[7]);
                path7.Add(ControlPoints[6]);
                path7.Add(ControlPoints[5]);

                paths3.Add(path7);

                Path path8 = new Path();
                path8.Add(ControlPoints[21]);
                path8.Add(ControlPoints[27]);
                path8.Add(ControlPoints[26]);
                path8.Add(ControlPoints[30]);
                path8.Add(ControlPoints[28]);
                path8.Add(ControlPoints[9]);
                path8.Add(ControlPoints[8]);
                path8.Add(ControlPoints[6]);
                path8.Add(ControlPoints[5]);

                paths3.Add(path8);

                // Barrack 4
                Path path9 = new Path();
                path9.Add(ControlPoints[34]);
                path9.Add(ControlPoints[33]);
                path9.Add(ControlPoints[30]);
                path9.Add(ControlPoints[28]);
                path9.Add(ControlPoints[9]);

                paths4.Add(path9);

                Path path10 = new Path();
                path10.Add(ControlPoints[34]);
                path10.Add(ControlPoints[33]);
                path10.Add(ControlPoints[32]);
                path10.Add(ControlPoints[31]);
                path10.Add(ControlPoints[29]);
                path10.Add(ControlPoints[4]);
                path10.Add(ControlPoints[3]);
                path10.Add(ControlPoints[5]);

                paths4.Add(path10);

                Path path11 = new Path();
                path11.Add(ControlPoints[34]);
                path11.Add(ControlPoints[33]);
                path11.Add(ControlPoints[32]);
                path11.Add(ControlPoints[31]);
                path11.Add(ControlPoints[29]);
                path11.Add(ControlPoints[28]);

                paths4.Add(path11);

                Path path12 = new Path();
                path12.Add(ControlPoints[38]);
                path12.Add(ControlPoints[24]);
                path12.Add(ControlPoints[25]);
                path12.Add(ControlPoints[26]);
                path12.Add(ControlPoints[30]);
                path12.Add(ControlPoints[28]);

                paths5.Add(path12);

                Path path13 = new Path();
                path13.Add(ControlPoints[38]);
                path13.Add(ControlPoints[36]);
                path13.Add(ControlPoints[40]);
                path13.Add(ControlPoints[35]);
                path13.Add(ControlPoints[33]);
                path13.Add(ControlPoints[32]);
                path13.Add(ControlPoints[31]);

                paths5.Add(path13);
            }
        }

        #region XNA Update Region

        public override void Update(GameTime gameTime)
        {
            // Update mouse positions
            Game1.MouseX = Mouse.GetState().X;
            Game1.MouseY = Mouse.GetState().Y;

            // Detect mouse click and create projectile

            if (Mouse.GetState().LeftButton == ButtonState.Pressed)
            {
                if (player.aaSprite.iFrameCount == 31)
                {
                    player.aaSprite.iFrameCount = 11;
                    player.aaSprite.iFrameOffsetY = 0;
                    player.aaSprite.Frame = 0;
                    player.aaSprite.FrameLength = 0.1f;
                }
            }
            else if (player.aaSprite.iFrameCount == 11)
            {
                player.aaSprite.iFrameOffsetY = 50;
                player.aaSprite.iFrameCount = 31;
                player.aaSprite.Frame = 0;
                player.aaSprite.FrameLength = 0.08f;
            }

            if (gameTime.TotalGameTime.TotalSeconds - lastClick > player.getFiringSpeed()
                && Mouse.GetState().LeftButton == ButtonState.Pressed)
            {
                player.Fire();
                lastClick = gameTime.TotalGameTime.TotalSeconds;
            }

            // Go through the lists and remove expired entries
            int n = projectiles.Count;
            int m = creeps.Count;
            int k = towers.Count;
            int l = barracks.Count;

            for (int i = 0; i < n; i++)
            {
                // Range exceeded

                if ((projectiles[i].position - projectiles[i].startPosition).Length() > projectiles[i].range)
                {
                    projectiles[i--] = projectiles[--n];

                    continue;
                }

                // Out of bounds map collision

                if (projectiles[i].position.X < 0
                    || projectiles[i].position.Y < 0
                    || projectiles[i].position.X > map.Width
                    || projectiles[i].position.Y > map.Height
                    || projectiles[i].fCollisionWithMap())
                {
                    projectiles[i--] = projectiles[--n];

                    continue;
                }

                if (i < 0) continue;

                if (projectiles[i].isPlayer)
                {
                    // Creep collision

                    for (int j = 0; j < m; j++)
                    {
                        if (creeps[j].fCollisionWithProjectile(projectiles[i]))
                        {
                            creeps[j].hit(projectiles[i], gameTime);
                            projectiles[i--] = projectiles[--n];

                            if (creeps[j].health <= 0)
                            {
                                player.GetExperienceAndMoney(creeps[j]);
                                creeps[j--] = creeps[--m];
                            }

                            break;
                        }
                    }

                    // Tower collision

                    for (int j = 0; j < k && i >= 0; j++)
                    {
                        if (towers[j].fCollisionWithProjectile(projectiles[i]))
                        {
                            towers[j].hit(projectiles[i], gameTime);
                            projectiles[i--] = projectiles[--n];

                            if (towers[j].health <= 0)
                            {
                                if (towers[j].aaSprite.t2dTexture == towerGlavnaTexture)
                                {
                                    guardianTowers--;
                                }

                                towers[j--] = towers[--k];
                            }

                            break;
                        }
                    }

                    // Barrack collision

                    for (int j = 0; j < l && i >= 0; j++)
                    {
                        bool isLast = (barracks[j].overlayTexture == barrackGlavniTexture);

                        if (isLast && guardianTowers > 0)
                        {
                            continue;
                        }

                        if (barracks[j].fCollisionWithProjectile(projectiles[i]))
                        {
                            barracks[j].hit(projectiles[i], gameTime);
                            projectiles[i--] = projectiles[--n];

                            if (barracks[j].health <= 0)
                            {
                                if (!Rush && isLast)
                                {
                                    ScreenEvent.Invoke("WIN", new EventArgs());
                                    return;
                                }

                                barracks[j--] = barracks[--l];
                            }

                            break;
                        }
                    }
                }
                else
                {
                    if (player.fCollisionWithProjectile(projectiles[i]))
                    {
                        player.hit(projectiles[i], gameTime);
                        if (player.health <= 0)
                        {
                            ScreenEvent.Invoke("LOSE", new EventArgs());
                            return;
                        }
                        projectiles[i--] = projectiles[--n];
                    }
                }
            }

            projectiles.RemoveRange(n, projectiles.Count - n);
            creeps.RemoveRange(m, creeps.Count - m);
            towers.RemoveRange(k, towers.Count - k);
            barracks.RemoveRange(l, barracks.Count - l);

            if (Rush && projectiles.Count == 0
                && creeps.Count == 0
                && barracks.Count == 0)
            {
                ScreenEvent.Invoke("WIN", new EventArgs());
                return;
            }
            
            // Update objects on map

            foreach (Tower t in towers)
            {
                t.Update(gameTime);
            }

            foreach (Barrack b in barracks)
            {
                b.Update(gameTime);
            }

            player.Update(gameTime);

            foreach (Creep c in creeps)
            {
                c.Update(gameTime);
            }

            foreach (Projectile p in projectiles)
            {
                p.Update(gameTime);
            }
            shop.Update(gameTime);

            statsBar.Update(gameTime);

            CheatCommandsUpdate();
            CheckEscapeUpdate();

            // Update part of map which is rendered

            updateScreenPosition();
            KeyboardControl.Update();
            base.Update(gameTime);
        }

        #endregion

        private void CheckEscapeUpdate()
        {
            if (KeyboardControl.KeyPressed(Keys.Escape))
            {
                ScreenEvent.Invoke("ESC", new EventArgs());
            }
        }

        private void CheatCommandsUpdate()
        {
            if (KeyboardControl.KeyPressed(Keys.M))
            {
                player.money = 100000;
            }

            if (KeyboardControl.KeyPressed(Keys.H))
            {
                player.maxHealth = player.health = 100000;
            }
        }

        #region XNA Draw Region

        // Draw all of the elements that make up the Title Screen
        public override void Draw(GameTime gameTime, SpriteBatch spriteBatch)
        {
            spriteBatch.Begin();

            map.Draw(spriteBatch);

            foreach (Projectile p in projectiles)
            {
                p.Draw(spriteBatch);
            }

            foreach (Barrack b in barracks)
            {
                b.Draw(spriteBatch);
            }

            foreach (Tower t in towers)
            {
                t.Draw(spriteBatch);
            }

            foreach (Creep c in creeps)
            {
                c.Draw(spriteBatch);
            }

            miniMap.Draw(spriteBatch);
            player.Draw(gameTime, spriteBatch);
            statsBar.Draw(spriteBatch);
            
            if (shop.Active)
            {
                shop.Draw(spriteBatch);
            }

            spriteBatch.Draw(cursorTexture, new Rectangle(Game1.MouseX - 11, Game1.MouseY - 11, 22, 22), Color.White);

            spriteBatch.End();

            /////////////////////////////////
            base.Draw(gameTime, spriteBatch);
        }

        #endregion

        #region Helper Methods

        public static void updateScreenPosition()
        {
            int dimX = map.Width;
            int dimY = map.Height;

            int screenWidth = Game1.ViewportX;
            int screenHeight = Game1.ViewportY;

            Vector2 playerPosition = player.absolutePosition;

            ScreenPosition.X = Math.Max(0, playerPosition.X - screenWidth / 2 + player.Width / 2);
            ScreenPosition.X = Math.Min(ScreenPosition.X, dimX - screenWidth);
            ScreenPosition.Y = Math.Max(0, playerPosition.Y - screenHeight / 2 + player.Height / 2);
            ScreenPosition.Y = Math.Min(ScreenPosition.Y, dimY - screenHeight);
        }

        public void InitializeControlPointsAndGraph()
        {
            NumOfControlPoints = 42;

            ControlPoints = new ControlPoint[NumOfControlPoints + 5];
            ControlPointsGraph = new int[NumOfControlPoints + 5, NumOfControlPoints + 5];

            for (int i = 0; i < NumOfControlPoints; i++)
            {
                for (int j = 0; j < NumOfControlPoints; j++)
                {
                    ControlPointsGraph[i, j] = -1;
                }
            }

            float r1 = 100;

            ControlPoints[1] = new ControlPoint(new Vector2(212, 3774), r1, 1);
            ControlPoints[2] = new ControlPoint(new Vector2(734, 3774), r1, 2);
            ControlPoints[3] = new ControlPoint(new Vector2(1148, 3432), r1, 3);
            ControlPoints[4] = new ControlPoint(new Vector2(1550, 4000), r1, 4);
            ControlPoints[5] = new ControlPoint(new Vector2(1111, 3050), r1, 5);
            ControlPoints[6] = new ControlPoint(new Vector2(1715, 3050), r1, 6);
            ControlPoints[7] = new ControlPoint(new Vector2(2050, 3305), r1, 7);
            ControlPoints[8] = new ControlPoint(new Vector2(2050, 2800), r1, 8);
            ControlPoints[9] = new ControlPoint(new Vector2(2440, 3050), r1, 9);
            ControlPoints[10] = new ControlPoint(new Vector2(120, 3050), r1, 10);
            ControlPoints[11] = new ControlPoint(new Vector2(140, 2688), r1, 11);
            ControlPoints[12] = new ControlPoint(new Vector2(1125, 1865), r1, 12);
            ControlPoints[13] = new ControlPoint(new Vector2(1120, 817), r1, 13);
            ControlPoints[14] = new ControlPoint(new Vector2(1120, 100), r1, 14);
            ControlPoints[15] = new ControlPoint(new Vector2(100, 100), r1, 15);
            ControlPoints[16] = new ControlPoint(new Vector2(1828, 160), r1, 16);
            ControlPoints[17] = new ControlPoint(new Vector2(2074, 180), r1, 17);
            ControlPoints[18] = new ControlPoint(new Vector2(1838, 755), r1, 18);
            ControlPoints[19] = new ControlPoint(new Vector2(2103, 1381), r1, 19);
            ControlPoints[20] = new ControlPoint(new Vector2(1750, 1711), r1, 20);
            ControlPoints[21] = new ControlPoint(new Vector2(1837, 2150), r1, 21);
            ControlPoints[22] = new ControlPoint(new Vector2(2809, 116), r1, 22);
            ControlPoints[23] = new ControlPoint(new Vector2(2896, 669), r1, 23);
            ControlPoints[24] = new ControlPoint(new Vector2(2829, 1238), r1, 24);
            ControlPoints[25] = new ControlPoint(new Vector2(2822, 1500), r1, 25);
            ControlPoints[26] = new ControlPoint(new Vector2(2474, 2000), r1, 26);
            ControlPoints[27] = new ControlPoint(new Vector2(2251, 2168), r1, 27);
            ControlPoints[28] = new ControlPoint(new Vector2(2760, 3105), r1, 28);
            ControlPoints[29] = new ControlPoint(new Vector2(3438, 4000), r1, 29);
            ControlPoints[30] = new ControlPoint(new Vector2(3396, 3090), r1, 30);
            ControlPoints[31] = new ControlPoint(new Vector2(4000, 4000), r1, 31);
            ControlPoints[32] = new ControlPoint(new Vector2(4000, 3100), r1, 32);
            ControlPoints[33] = new ControlPoint(new Vector2(4025, 2605), r1, 33);
            ControlPoints[34] = new ControlPoint(new Vector2(3450, 1950), r1, 34);
            ControlPoints[35] = new ControlPoint(new Vector2(3976, 1929), r1, 35);
            ControlPoints[36] = new ControlPoint(new Vector2(3977, 1222), r1, 36);
            ControlPoints[37] = new ControlPoint(new Vector2(3470, 1050), r1, 37);
            ControlPoints[38] = new ControlPoint(new Vector2(3440, 647), r1, 38);
            ControlPoints[39] = new ControlPoint(new Vector2(4000, 640), r1, 39);
            ControlPoints[40] = new ControlPoint(new Vector2(3980, 1515), r1, 40);
            ControlPoints[41] = new ControlPoint(new Vector2(3441, 129), r1, 41);
            ControlPoints[42] = new ControlPoint(new Vector2(3989, 120), r1, 42);


            ControlPointsGraph[1, 2] = 1;
            ControlPointsGraph[1, 10] = 1;
            ControlPointsGraph[2, 3] = 1;
            ControlPointsGraph[2, 4] = 1;
            ControlPointsGraph[3, 4] = 1;
            ControlPointsGraph[3, 5] = 1;
            ControlPointsGraph[4, 29] = 1;
            ControlPointsGraph[5, 6] = 1;
            ControlPointsGraph[5, 10] = 1;
            ControlPointsGraph[5, 12] = 1;
            ControlPointsGraph[6, 7] = 1;
            ControlPointsGraph[6, 8] = 1;
            ControlPointsGraph[7, 9] = 1;
            ControlPointsGraph[8, 9] = 1;
            ControlPointsGraph[9, 28] = 1;
            ControlPointsGraph[10, 11] = 1;
            ControlPointsGraph[11, 12] = 1;
            ControlPointsGraph[11, 15] = 1;
            ControlPointsGraph[12, 13] = 1;
            ControlPointsGraph[13, 14] = 1;
            ControlPointsGraph[13, 16] = 1;
            ControlPointsGraph[13, 18] = 1;
            ControlPointsGraph[14, 15] = 1;
            ControlPointsGraph[14, 16] = 1;
            ControlPointsGraph[14, 18] = 1;
            ControlPointsGraph[16, 17] = 1;
            ControlPointsGraph[16, 18] = 1;
            ControlPointsGraph[17, 18] = 1;
            ControlPointsGraph[17, 19] = 1;
            ControlPointsGraph[18, 19] = 1;
            ControlPointsGraph[18, 20] = 1;
            ControlPointsGraph[20, 21] = 1;
            ControlPointsGraph[21, 27] = 1;
            ControlPointsGraph[22, 23] = 1;
            ControlPointsGraph[22, 38] = 1;
            ControlPointsGraph[22, 40] = 1;
            ControlPointsGraph[23, 24] = 1;
            ControlPointsGraph[23, 37] = 1;
            ControlPointsGraph[23, 38] = 1;
            ControlPointsGraph[23, 40] = 1;
            ControlPointsGraph[24, 25] = 1;
            ControlPointsGraph[24, 37] = 1;
            ControlPointsGraph[24, 38] = 1;
            ControlPointsGraph[25, 26] = 1;
            ControlPointsGraph[26, 27] = 1;
            ControlPointsGraph[26, 30] = 1;
            ControlPointsGraph[28, 30] = 1;
            ControlPointsGraph[28, 29] = 1;
            ControlPointsGraph[29, 31] = 1;
            ControlPointsGraph[30, 32] = 1;
            ControlPointsGraph[30, 33] = 1;
            ControlPointsGraph[31, 32] = 1;
            ControlPointsGraph[32, 33] = 1;
            ControlPointsGraph[33, 34] = 1;
            ControlPointsGraph[33, 35] = 1;
            ControlPointsGraph[34, 35] = 1;
            ControlPointsGraph[34, 40] = 1;
            ControlPointsGraph[35, 40] = 1;
            ControlPointsGraph[36, 37] = 1;
            ControlPointsGraph[36, 38] = 1;
            ControlPointsGraph[36, 39] = 1;
            ControlPointsGraph[36, 40] = 1;
            ControlPointsGraph[37, 38] = 1;
            ControlPointsGraph[37, 39] = 1;
            ControlPointsGraph[38, 39] = 1;
            ControlPointsGraph[38, 41] = 1;
            ControlPointsGraph[38, 42] = 1;
            ControlPointsGraph[39, 41] = 1;
            ControlPointsGraph[39, 42] = 1;
            ControlPointsGraph[41, 42] = 1;


            for (int i = 1; i <= NumOfControlPoints; i++)
            {
                for (int j = 1; j <= NumOfControlPoints; j++)
                {
                    if (ControlPointsGraph[i, j] == 1)
                    {
                        ControlPointsGraph[j, i] = 1;
                    }
                }
            }

            ControlPointsGraphList = new List<int>[NumOfControlPoints + 5];

            for (int i = 1; i <= NumOfControlPoints; i++)
            {
                ControlPointsGraphList[i] = new List<int>();

                for (int j = 1; j <= NumOfControlPoints; j++)
                {
                    if (ControlPointsGraph[i, j] == 1)
                    {
                        ControlPointsGraphList[i].Add(j);
                    }
                }
            }
        }

        public static Vector2 randomVector(float left, float right)
        {
            Random randFloat = new Random();

            float range = right - left;

            float randx = left + (float) randFloat.NextDouble() * range;
            float randy = left + (float) randFloat.NextDouble() * range;

            return new Vector2(randx, randy);
        }

        #endregion
    }
}
