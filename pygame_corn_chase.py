import pygame, sys
from pygame.locals import *

pygame.init()

# assign fps value
FPS = 60
FramesPerSec = pygame.time.Clock()

# load images
redbg = pygame.image.load("ccg/redbg.PNG")
orangebg = pygame.image.load("ccg/orangebg.PNG")
yellowbg = pygame.image.load("ccg/yellowbg.PNG")
greenbg = pygame.image.load("ccg/greenbg.PNG")
bluebg = pygame.image.load("ccg/bluebg.PNG")

pause_pic = pygame.image.load("ccg/pause.PNG")
play_pic = pygame.image.load("ccg/play.PNG")
home_pic = pygame.image.load("ccg/home.PNG")
restart_pic = pygame.image.load("ccg/restart.PNG")

groundc, grounds = pygame.image.load("ccg/groundc50.png"), pygame.image.load("ccg/grounds.png")
groundl, groundr = pygame.image.load("ccg/groundl50.png"), pygame.image.load("ccg/groundr50.png")
groundt = pygame.image.load("ccg/groundt50.png")
groundtc = pygame.image.load("ccg/groundtc.png")
groundtr, groundtl = pygame.image.load("ccg/groundtr50.png"), pygame.image.load("ccg/groundtl50.png")
soilbs = pygame.image.load("ccg/soilbs50.png")
soilbdc = pygame.image.load("ccg/soilbdc50.png")
soilbdl, soilbdr = pygame.image.load("ccg/soilbdl50.png"), pygame.image.load("ccg/soilbdr50.png")
soilc = pygame.image.load("ccg/soilc50.png")
soill, soilr = pygame.image.load("ccg/soill50.png"), pygame.image.load("ccg/soilr50.png")
soil = pygame.image.load("ccg/soil50.png")
cactus = pygame.image.load("ccg/cactus.png")
cloud1, cloud2 = pygame.image.load("ccg/cloud1.PNG"), pygame.image.load("ccg/cloud2.PNG")

chickenl1, chickenr1 = pygame.image.load("ccg/chickenl1.PNG"), pygame.image.load("ccg/chickenr1.PNG")
chickenl = (chickenl1, pygame.image.load("ccg/chickenl2.PNG"), chickenl1, pygame.image.load("ccg/chickenl3.PNG"))
chickenr = (chickenr1, pygame.image.load("ccg/chickenr2.PNG"), chickenr1, pygame.image.load("ccg/chickenr3.PNG"))
bigchicken = pygame.image.load("ccg/chickenl300.png")

corn = pygame.image.load("ccg/corn.png")
egg = pygame.image.load("ccg/egg.png")
taco = pygame.image.load("ccg/taco.png")

# colours and fonts
white = (255, 255, 255)
grey = (70, 70, 70)
black = (0, 0, 0)
red = (255, 158, 158)

font30 = pygame.font.Font("Winkle-Regular.ttf", 30)
font50 = pygame.font.Font("Winkle-Regular.ttf", 50)
font75 = pygame.font.Font("Winkle-Regular.ttf", 75)
font100 = pygame.font.Font("Winkle-Regular.ttf", 100)

cornpun = font75.render("a-maize-ing!", True, black)
eggpun = font75.render("egg-cellent!", True, black)
tacopun = font75.render("spec-taco-lar!", True, black)
pun = [0, cornpun, eggpun, tacopun]

# global variables
screen_width, screen_height = 600, 600
bs = 50 # block size
food = (corn, egg, taco)

# display window
window = pygame.display.set_mode((screen_width, screen_height))
pygame.display.set_caption("corny chicken")


# world class
class World():
    def __init__(self, layout):
        self.blocks = []
        self.clouds = []
        row_count = len(layout)-1
        for row in layout:
            col_count = 0
            for block in row:
                col_count += 1
                if block==0:
                    continue
                elif type(block)==tuple and block[0]=="ch":
                    c = Cloud(cloud1, col_count*bs-30, screen_height-100-row_count*bs,
                              int(block[1])*45, int(block[2]))
                    self.clouds.append(c)
                    self.blocks.append((c.image, c.rect))
                elif type(block)==tuple and block[0]=="cv":
                    c = Cloud(cloud2, col_count*bs-27, screen_height-100-row_count*bs,
                              int(block[1])*45, int(block[2]), "v")
                    self.clouds.append(c)
                    self.blocks.append((c.image, c.rect))
                else:
                    block_rect = block.get_rect()
                    block_rect.x = col_count*bs-25
                    block_rect.y = screen_height-75-row_count*bs
                    block_rect.size = (40, 40)
                    self.blocks.append((block, block_rect))
            row_count -= 1

    def draw(self):
        for block in self.blocks:
            window.blit(block[0], block[1])

# cloud class
class Cloud(pygame.sprite.Sprite):
    def __init__(self, img, x, y, dist, speed=1, direction="h"):
        super().__init__()
        self.image = img
        self.rect = self.image.get_rect()
        self.rect.x, self.rect.y = x, y
        self.rect.size = (40, 20)
        self.initialx, self.initialy = x, y
        self.dist = dist
        self.speed, self.direction = speed, direction
        self.speedi = speed

    def update(self):
        if self.direction == "h": # horizontal
            self.rect.move_ip(self.speed, 0)
            if self.speedi > 0:
                if self.rect.left < self.initialx or self.rect.right > self.initialx + self.dist:
                    self.speed = -self.speed
            if self.speedi < 0:
                if self.rect.left < self.initialx - self.dist or self.rect.left > self.initialx:
                    self.speed = -self.speed
        else:
            self.rect.move_ip(0, self.speed)
            if self.speedi > 0:
                if self.rect.top < self.initialy or self.rect.top > self.initialy + self.dist:
                    self.speed = -self.speed
            else:
                if self.rect.top < self.initialy - self.dist or self.rect.top > self.initialy:
                    self.speed = -self.speed

        window.blit(self.image, self.rect)

# player class
class Player():
    def __init__(self, x, y):
        self.initialx, self.initialy = x, y
        self.reset(x,y)

    def reset(self, x, y):
        self.imgtpll = chickenl
        self.imgtplr = chickenr
        self.image = chickenr1
        self.rect = self.image.get_rect()
        self.rect.x, self.rect.y = x, y
        self.rect.size = (39, 45)
        self.width, self.height = self.rect.size
        self.vv = 0 # vertical velocity
        self.floating = True
        self.jumping = 0
        self.direction = "r"
        self.counter, self.index = 0, 0

    def update(self, world):
        global level_completed
        global world_index
        dx, dy = 0, 0
        animate_cooldown = 7

        # movement
        key = pygame.key.get_pressed()
        if key[pygame.K_SPACE] and self.floating == False:
            self.vv = 0
            self.jumping = 4
            self.floating = True
        if key[pygame.K_RIGHT] or key[pygame.K_d]:
            dx = 3
            self.direction = "r"
            self.counter += 1
            if self.rect.x + dx > screen_width - 65:
                dx = (screen_width - 65) - self.rect.x
        if key[pygame.K_LEFT] or key[pygame.K_a]:
            dx = -3
            self.direction = "l"
            self.counter += 1
            if self.rect.x + dx < 25:
                dx = 25 - self.rect.x
        if not key[pygame.K_RIGHT] and not key[pygame.K_LEFT]:
            self.index = 0
            if self.direction == "r":
                self.image = chickenr1
            if self.direction == "l":
                self.image = chickenl1

        # jump gravity
        if self.jumping:
            self.vv -= 4
            self.jumping -= 1
        else:
            self.vv += 3
            if self.vv > 10:
                self.vv = 10
        dy += self.vv
        if self.rect.y + dy > screen_height - 75:
            dy = (screen_height - 75) - self.rect.y
        if self.rect.y + dy < 75:
            dy = 75 - self.rect.y

        # animation
        if self.counter > animate_cooldown:
            self.counter = 0
            self.index += 1
            if self.index >= len(chickenl):
                self.index = 0
            if self.direction == "r":
                self.image = self.imgtplr[self.index]
            if self.direction == "l":
                self.image = self.imgtpll[self.index]

        # check for collision with world blocks
        for block in world.blocks:
            if block[0] in food and block[1].colliderect(self.rect.x + dx, self.rect.y + dy, self.width, self.height):
                level_completed = True
                world_index += 1
                continue
            if block[1].colliderect(self.rect.x + dx, self.rect.y, self.width, self.height):
                dx = 0
                if block[0] == cactus:
                    self.reset(self.initialx, self.initialy)
            if block[1].colliderect(self.rect.x, self.rect.y + dy, self.width, self.height):
                if block[0] == cactus:
                    self.reset(self.initialx, self.initialy)
                if self.vv < 0:
                    dy = block[1].bottom - self.rect.top
                    self.vv = 0
                else:
                    dy = block[1].top - self.rect.bottom
                    self.vv = 0
                    self.floating = False

        self.rect.x += dx
        self.rect.y += dy

        window.blit(self.image, self.rect)

# button class
class Button():
    def __init__(self, pic, x, y):
        self.image = pic
        self.rect = self.image.get_rect()
        self.rect.x, self.rect.y = x, y

    def clicked(self):
        pos = pygame.mouse.get_pos()
        if self.rect.collidepoint(pos):
            return True
        return False


# buttons
pause_button = Button(pause_pic, screen_width-75, 25)
play_button = Button(play_pic, (screen_width-bs)//2, 300)
restart_button = Button(restart_pic, (screen_width-bs)//4*3, 300)
home_button = Button(home_pic, (screen_width-bs)//4, 300)
pause_screen_buttons = (play_button, restart_button, home_button)

# sprite groups
cloudgrp = pygame.sprite.Group()

# world setup
levelcorn = [[corn,0,0,0,0,0,0,0,0,0,0],
          [groundl,groundr,0,0,0,0,0,0,0,0,0],
          [0,0,0,0,0,("ch","3", "-1"),0,0,0,0,0],
          [0,0,0,0,0,0,("ch","3", "1"),0,0,0,0],
          [0,0,0,0,0,0,0,0,0,groundt,0],
          [0,0,0,groundt,0,0,0,0,groundtl,soilr,0],
          [0,0,groundtl,soil,groundtr,0,0,groundtl,soil,soilr,0],
          [groundl,groundc,soilbdl,soilbdc,soilbdr,groundc,groundc,soilbdl,soilbdc,soilbdr,groundr]]

levelegg = [[egg,0,0,0,0,0,0,0,0,0,0],
            [0,groundl,groundr,0,0,0,0,0,0,0,0],
            [0,0,0,groundl,groundc, groundr,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,("cv","2", "-1"),("cv","2", "1"),0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,groundt,0,0],
            [0,0,0,0,0,0,0,groundtl,soilr,0,0],
            [0,0,0,0,0,0,groundtl,soil,soilr,0,0],
            [groundl,groundc,groundc,groundc,groundc,groundc,soilbdl,soilbdc,soilbdr,groundc,groundr]]

leveltaco = [[0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,0,0,0],
            [0,0,0,0,0,0,0,0,("ch","3","-1"),0,0],
            [0,0,0,0,0,0,0,cactus,0,0,0],
            [0,0,0,0,0,0,0,grounds,0,0,0],
            [0,0,0,groundt,("cv","3", "-1"),0,0,0,grounds,cactus,0],
            [0,0,groundtl,soilr,0,0,0,0,0,groundt,0],
            [0,groundtl,soil,soilr,cactus,0,0,0,0,soilc,taco],
            [groundl,soilbdl,soilbdc,soilbdr,groundc,groundc,groundc,groundc,groundc,soilbs,groundr]]

# creating new game
world_tpl = (World(levelcorn), World(levelegg), World(leveltaco))
world_index = 0
player1 = Player(25, screen_height-75)
level_completed = False
start_game = False
paused = False

# game loop
while True:
    cont = False
    click = False
    for event in pygame.event.get():
        if event.type == QUIT:
            pygame.quit()
            sys.exit()
        if event.type == pygame.KEYDOWN and event.key == pygame.K_RETURN:
            cont = True
        if event.type == MOUSEBUTTONDOWN:
            click = True

    if not start_game:
        window.blit(yellowbg, (0, 0))
        corny = font100.render("corny", True, grey)
        chicken = font100.render("chicken", True, grey)
        press = font50.render("press 'enter' to start", True, grey)
        pw = press.get_width()
        window.blit(corny, (110, 180))
        window.blit(chicken, (75, 270))
        window.blit(bigchicken, (300,100))
        pygame.draw.rect(window, white, ((screen_width-pw)//2-15, 435, pw+30, press.get_height()+30))
        window.blit(press, ((screen_width-pw)//2, 450))
        if cont:
            start_game = True

    elif not level_completed and world_index >= len(world_tpl):
        window.blit(redbg, (0,0))
        end = font50.render("no more levels...", True, black)
        window.blit(end, ((screen_width-end.get_width())//2, (screen_height-end.get_height())//2))

    elif not level_completed:
        window.blit(bluebg, (0, 0))
        current_world = world_tpl[world_index]
        current_world.draw()

        if click and pause_button.clicked() or cont:
            paused = True
        if paused:
            window.blit(player1.image, player1.rect)
            s = pygame.Surface((screen_width, screen_height))  # the size of your rect
            s.set_alpha(200)  # alpha level
            s.fill(white)  # this fills the entire surface
            window.blit(s, (0, 0))
            paused = font100.render("paused", True, black)
            window.blit(paused, ((screen_width-paused.get_width())//2, 200))
            for button in pause_screen_buttons:
                window.blit(button.image, button.rect)
            if click and play_button.clicked():
                paused = False
            if click and home_button.clicked():
                player1.reset(25, screen_height-75)
                world_index = 0
                start_game = False
                paused = False
            if click and restart_button.clicked():
                player1.reset(25, screen_height-75)
                paused = False

        else:
            for cloud in current_world.clouds:
                cloud.update()
            player1.update(current_world)
            window.blit(pause_button.image, pause_button.rect)

    elif level_completed:
        window.blit(greenbg, (0, 0))
        text = pun[world_index]
        textw, texth = text.get_width(), text.get_height()
        textx, texty = (screen_width-textw)//2, (screen_height-texth)//2 - 30
        window.blit(text, (textx, texty))
        conttext = font30.render("press 'enter' to continue", True, grey)
        cw = conttext.get_width()
        pygame.draw.rect(window, white, ((screen_width - cw) // 2 - 15, 460, cw + 30, conttext.get_height() + 30))
        window.blit(conttext, ((screen_width-conttext.get_width())//2, 475))
        pic = food[world_index-1]
        window.blit(pic,((screen_width-bs)//2, texty - bs - 15))
        window.blit(pic, ((screen_width - bs)//2 - bs*2, texty - bs - 15))
        window.blit(pic, ((screen_width - bs)//2 + bs*2, texty - bs - 15))
        window.blit(pic, ((screen_width - bs) // 2, texty + texth + 15))
        window.blit(pic, ((screen_width - bs) // 2 - bs*2, texty + texth + 15))
        window.blit(pic, ((screen_width - bs) // 2 + bs*2, texty + texth + 15))
        if cont:
            level_completed = False
            player1.reset(25, screen_height-75)

    pygame.display.update()
    FramesPerSec.tick(FPS)